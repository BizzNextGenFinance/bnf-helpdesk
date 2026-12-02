import { Client } from '@microsoft/microsoft-graph-client';
import { ClientSecretCredential } from '@azure/identity';
import { TokenCredentialAuthenticationProvider } from '@microsoft/microsoft-graph-client/authProviders/azureTokenCredentials';
import logger from '../common/logger';
import { env } from '../common/config';
import {
    Case,
    Conversation,
    Message,
    SenderType,
    MessageType,
    CaseStatus,
} from '../models';
import { channelRouter } from '../channels';

const serviceLogger = logger.child({ context: 'email-ingestion-service' });

export interface EmailIngestionResult {
    success: boolean;
    caseNumber?: string;
    messageId?: string;
    error?: string;
}

interface GraphMessage {
    id: string;
    subject: string;
    from?: {
        emailAddress?: {
            address?: string;
        };
    };
    body?: {
        content?: string;
    };
    isRead: boolean;
}

class EmailIngestionService {
    private graphClient: Client | null = null;
    private isPolling = false;
    private pollInterval: NodeJS.Timeout | null = null;

    isConfigured(): boolean {
        const { clientId, clientSecret, tenantId, userEmail } = env.notification.email.graph;
        return !!(clientId && clientSecret && tenantId && userEmail);
    }

    private initializeClient(): Client {
        if (this.graphClient) {
            return this.graphClient;
        }

        const { clientId, clientSecret, tenantId } = env.notification.email.graph;

        const credential = new ClientSecretCredential(
            tenantId!,
            clientId!,
            clientSecret!
        );

        const authProvider = new TokenCredentialAuthenticationProvider(credential, {
            scopes: ['https://graph.microsoft.com/.default'],
        });

        this.graphClient = Client.initWithMiddleware({
            authProvider,
        });

        return this.graphClient;
    }

    startPolling(): void {
        if (!this.isConfigured()) {
            serviceLogger.warn('Microsoft Graph API not configured, email polling disabled');
            return;
        }

        if (this.pollInterval) {
            serviceLogger.warn('Email polling already started');
            return;
        }

        const intervalMs = env.notification.email.graph.pollIntervalMs;
        serviceLogger.info({ intervalMs }, 'Starting email polling via Microsoft Graph API');

        // Poll immediately on start
        this.pollInbox();

        // Then poll at regular intervals
        this.pollInterval = setInterval(() => {
            this.pollInbox();
        }, intervalMs);
    }

    stopPolling(): void {
        if (this.pollInterval) {
            clearInterval(this.pollInterval);
            this.pollInterval = null;
            serviceLogger.info('Email polling stopped');
        }
    }

    private async pollInbox(): Promise<void> {
        if (this.isPolling) {
            serviceLogger.debug('Already polling, skipping this cycle');
            return;
        }

        this.isPolling = true;

        try {
            await this.fetchAndProcessEmails();
        } catch (error) {
            serviceLogger.error({ error }, 'Error polling inbox via Graph API');
        } finally {
            this.isPolling = false;
        }
    }

    private async fetchAndProcessEmails(): Promise<void> {
        const client = this.initializeClient();
        const userEmail = env.notification.email.graph.userEmail;

        try {
            // Fetch unread emails with case number pattern in subject
            const response = await client
                .api(`/users/${userEmail}/mailFolders/inbox/messages`)
                .filter("isRead eq false and contains(subject, '[BNF-')")
                .select('id,subject,from,body,isRead')
                .top(50)
                .get();

            const messages: GraphMessage[] = response.value || [];
            serviceLogger.info({ count: messages.length }, 'Found unread emails with case numbers');

            for (const message of messages) {
                await this.processEmail(client, userEmail!, message);
            }
        } catch (error) {
            serviceLogger.error({ error }, 'Error fetching emails from Graph API');
            throw error;
        }
    }

    private async processEmail(
        client: Client,
        userEmail: string,
        email: GraphMessage
    ): Promise<EmailIngestionResult> {
        const subject = email.subject || '';
        const from = email.from?.emailAddress?.address || '';
        const body = email.body?.content || '';

        serviceLogger.info({ subject, from }, 'Processing email');

        try {
            // Extract case number from subject: [BNF-2026-00001]
            const caseNumber = this.extractCaseNumber(subject);
            if (!caseNumber) {
                serviceLogger.warn({ subject }, 'Could not extract case number from subject');
                await this.markAsRead(client, userEmail, email.id);
                return {
                    success: false,
                    error: 'Case number not found in subject',
                };
            }

            // Find the case
            const caseData = await Case.findOne({ where: { caseNumber } });
            if (!caseData) {
                serviceLogger.warn({ caseNumber }, 'Case not found');
                await this.markAsRead(client, userEmail, email.id);
                return {
                    success: false,
                    caseNumber,
                    error: 'Case not found',
                };
            }

            // Check if case is closed
            if (caseData.status === CaseStatus.CLOSED) {
                serviceLogger.warn({ caseNumber }, 'Case is closed');
                await this.markAsRead(client, userEmail, email.id);
                return {
                    success: false,
                    caseNumber,
                    error: 'Case is closed',
                };
            }

            // Extract clean reply content (remove HTML tags and quoted text)
            const replyContent = this.extractReplyContent(body);

            // Find conversation
            const conversation = await Conversation.findOne({
                where: { caseId: caseData.id },
            });

            if (!conversation) {
                serviceLogger.warn({ caseNumber }, 'Conversation not found');
                await this.markAsRead(client, userEmail, email.id);
                return {
                    success: false,
                    caseNumber,
                    error: 'Conversation not found',
                };
            }

            // Store the agent's reply as a message
            const message = await Message.create({
                conversationId: conversation.id,
                senderType: SenderType.AGENT,
                senderId: caseData.assignedTo,
                messageType: MessageType.TEXT,
                content: replyContent,
                isInternalNote: false,
            });

            // Route reply to customer via their original channel
            await this.routeToCustomer(caseData, conversation, replyContent);

            // Mark email as read
            await this.markAsRead(client, userEmail, email.id);

            serviceLogger.info(
                { caseNumber, messageId: message.id },
                'Email processed and routed to customer'
            );

            return {
                success: true,
                caseNumber,
                messageId: message.id,
            };
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            serviceLogger.error({ error: errorMessage, subject }, 'Failed to process email');
            return {
                success: false,
                error: errorMessage,
            };
        }
    }

    private async markAsRead(client: Client, userEmail: string, messageId: string): Promise<void> {
        try {
            await client
                .api(`/users/${userEmail}/messages/${messageId}`)
                .patch({ isRead: true });
        } catch (error) {
            serviceLogger.error({ error, messageId }, 'Failed to mark email as read');
        }
    }

    private extractCaseNumber(subject: string): string | null {
        // Extract case number from subject like: [BNF-2026-00001] ...
        // or Re: [BNF-2026-00001] ...
        const match = subject.match(/\[([A-Z]+-\d{4}-\d+)\]/i);
        return match ? match[1].toUpperCase() : null;
    }

    private extractReplyContent(body: string): string {
        serviceLogger.info('=== EMAIL CONTENT EXTRACTION START ===');
        serviceLogger.info({ rawBodyLength: body.length }, 'Step 0: Raw HTML body received');
        serviceLogger.debug({ rawBody: body.substring(0, 500) }, 'Raw body preview (first 500 chars)');

        // Remove HTML tags
        let text = body.replace(/<[^>]*>/g, ' ');
        serviceLogger.info({ afterHtmlStrip: text.substring(0, 300) }, 'Step 1: After HTML tag removal');

        // Decode HTML entities
        text = text
            .replace(/&nbsp;/g, ' ')
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'");
        serviceLogger.info({ afterEntityDecode: text.substring(0, 300) }, 'Step 2: After HTML entity decode');

        // Normalize whitespace
        text = text.replace(/\s+/g, ' ').trim();
        serviceLogger.info({ afterNormalize: text.substring(0, 300) }, 'Step 3: After whitespace normalization');

        // Cut off at common reply separator patterns (look within text, not just line start)
        // IMPORTANT: Use \b word boundary to avoid matching inside words like "organization"
        const separatorPatterns = [
            /\bOn \w{3}, \d{1,2} \w{3}.*?wrote:/i,      // "On Wed, 2 Dec... wrote:" (specific date format)
            /\bOn .+<[^>]+@[^>]+>\s*wrote/i,            // "On ... <email> wrote" (with email in angle brackets)
            /-+\s*Original Message\s*-+/i,              // "--- Original Message ---"
            /\bFrom:\s*.*BNF Helpdesk/i,                // "From: BNF Helpdesk"
            /\bFrom:\s*.*@bnfl\.in/i,                   // "From: ...@bnfl.in"
            /_{3,}/,                                     // "___" separator
            /-{3,}/,                                     // "---" separator
            /\[cid:/i,                                   // Embedded image references
            /This is an automated message/i,            // Footer text
            /© \d{4} Business NextGen/i,                // Copyright footer
        ];

        for (const pattern of separatorPatterns) {
            const match = text.match(pattern);
            if (match && match.index !== undefined) {
                serviceLogger.info({ pattern: pattern.toString(), matchedAt: match.index }, 'Step 4: Found separator pattern');
                text = text.substring(0, match.index).trim();
            }
        }
        serviceLogger.info({ afterSeparatorCut: text }, 'Step 4: After separator patterns cut');

        // Remove common email warnings by filtering out warning sentences
        // Split into sentences, filter out those with warning keywords, rejoin
        const warningKeywords = [
            /⚠️?\s*warning/i,
            /\[external\]/i,
            /external.*sender/i,
            /outside.*organization/i,
            /exercise.*caution/i,
            /be\s+careful/i,
            /verify.*sender/i,
            /this\s+(email|message)\s+is\s+from\s+external/i,
        ];

        // Split by sentence boundaries (period, exclamation, question mark followed by space or end)
        const sentences = text.split(/(?<=[.!?])\s+/);
        serviceLogger.info({ sentenceCount: sentences.length, sentences }, 'Step 5: Split into sentences');

        const filteredSentences = sentences.filter(sentence => {
            const trimmed = sentence.trim();
            if (!trimmed) return false;
            // Keep sentence if it doesn't match any warning pattern
            const isWarning = warningKeywords.some(pattern => pattern.test(trimmed));
            if (isWarning) {
                serviceLogger.info({ removedSentence: trimmed }, 'Step 5: Removing warning sentence');
            }
            return !isWarning;
        });
        text = filteredSentences.join(' ').trim();
        serviceLogger.info({ afterWarningFilter: text }, 'Step 5: After warning sentence filter');

        // Remove quoted lines (lines starting with >)
        const lines = text.split(/\n/);
        const cleanLines = lines.filter(line => !line.trim().startsWith('>'));

        const finalText = cleanLines.join('\n').trim();
        serviceLogger.info({ finalContent: finalText, finalLength: finalText.length }, '=== FINAL EXTRACTED CONTENT ===');

        return finalText;
    }

    private async routeToCustomer(
        caseData: Case,
        conversation: Conversation,
        content: string
    ): Promise<void> {
        try {
            await channelRouter.routeOutbound({
                channel: caseData.channel,
                conversationId: conversation.id,
                recipientIdentifier: caseData.customerMobile,
                content,
                senderType: SenderType.AGENT,
                messageType: MessageType.TEXT,
                metadata: {
                    caseId: caseData.id,
                },
            });

            serviceLogger.info(
                { caseNumber: caseData.caseNumber, channel: caseData.channel },
                'Reply routed to customer'
            );
        } catch (error) {
            serviceLogger.error(
                { error, caseNumber: caseData.caseNumber },
                'Failed to route reply to customer'
            );
            throw error;
        }
    }
}

export const emailIngestionService = new EmailIngestionService();
