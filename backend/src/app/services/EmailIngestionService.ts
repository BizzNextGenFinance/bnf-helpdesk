import { Client } from '@microsoft/microsoft-graph-client';
import { ClientSecretCredential } from '@azure/identity';
import { TokenCredentialAuthenticationProvider } from '@microsoft/microsoft-graph-client/authProviders/azureTokenCredentials';
import logger from '../common/logger';
import { env } from '../common/config';
import { Case, Conversation, Message, SenderType, MessageType, CaseStatus } from '../models';
import { UploaderType, AttachmentSourceChannel } from '../models/enums';
import { channelRouter } from '../channels';
import { caseService, EscalateCaseDto } from './CaseService';
import {
    attachmentIngestionService,
    AttachmentIngestionResult,
} from './AttachmentIngestionService';
import { caseRepository } from '../repositories';

const serviceLogger = logger.child({ context: 'email-ingestion-service' });

export interface EmailIngestionResult {
    success: boolean;
    caseNumber?: string;
    messageId?: string;
    action?: EmailAction;
    error?: string;
}

export enum EmailAction {
    REPLY_TO_CUSTOMER = 'reply_to_customer',
    ESCALATE_TO_GRO = 'escalate_to_gro',
    ADD_INTERNAL_NOTE = 'add_internal_note',
    CLOSE_CASE = 'close_case',
}

interface AIEmailProcessingResponse {
    action: EmailAction;
    content: string;
    escalation_reason: string | null;
    confidence: number;
    timestamp: string;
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
    hasAttachments?: boolean;
}

interface GraphAttachment {
    '@odata.type': string;
    id: string;
    name: string;
    contentType: string;
    size: number;
    contentBytes?: string;
}

interface ProcessedAttachment {
    id: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    downloadUrl: string;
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

        const credential = new ClientSecretCredential(tenantId!, clientId!, clientSecret!);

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

            // Use AI to extract reply content and detect intent
            const aiResult = await this.processEmailWithAI(body, caseNumber);

            if (!aiResult.content || aiResult.content.trim() === '') {
                serviceLogger.warn({ caseNumber }, 'No content extracted from email');
                await this.markAsRead(client, userEmail, email.id);
                return {
                    success: false,
                    caseNumber,
                    error: 'No content extracted from email reply',
                };
            }

            serviceLogger.info(
                { caseNumber, action: aiResult.action, confidence: aiResult.confidence },
                'AI processed email'
            );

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

            // Extract attachments from email (only for reply to customer)
            let attachments: ProcessedAttachment[] = [];
            if (aiResult.action === EmailAction.REPLY_TO_CUSTOMER || !aiResult.action) {
                attachments = await this.extractAttachments(
                    client,
                    userEmail!,
                    email.id,
                    caseData.id,
                    caseData.assignedTo
                );
                if (attachments.length > 0) {
                    serviceLogger.info(
                        { caseNumber, count: attachments.length },
                        'Extracted attachments from email'
                    );
                }
            }

            // Handle based on detected action
            let messageId: string | undefined;

            switch (aiResult.action) {
                case EmailAction.ESCALATE_TO_GRO:
                    await this.handleEscalation(
                        caseData,
                        conversation,
                        aiResult.content,
                        aiResult.escalation_reason
                    );
                    serviceLogger.info({ caseNumber }, 'Case escalated to GRO via email');
                    break;

                case EmailAction.ADD_INTERNAL_NOTE:
                    await this.handleInternalNote(caseData, conversation, aiResult.content);
                    serviceLogger.info({ caseNumber }, 'Internal note added via email');
                    break;

                case EmailAction.CLOSE_CASE:
                    await this.handleCloseCase(caseData, conversation, aiResult.content);
                    serviceLogger.info({ caseNumber }, 'Case closed via email');
                    break;

                case EmailAction.REPLY_TO_CUSTOMER:
                default:
                    messageId = await this.handleReplyToCustomer(
                        caseData,
                        conversation,
                        aiResult.content,
                        attachments
                    );
                    serviceLogger.info(
                        { caseNumber, messageId, attachmentCount: attachments.length },
                        'Reply sent to customer via email'
                    );
                    break;
            }

            // Mark email as read
            await this.markAsRead(client, userEmail, email.id);

            return {
                success: true,
                caseNumber,
                messageId,
                action: aiResult.action,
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

    private async processEmailWithAI(
        rawBody: string,
        caseNumber: string
    ): Promise<AIEmailProcessingResponse> {
        // AI_ENGINE_URL is typically http://localhost:8000/api/v1/chat/
        // We need http://localhost:8000/api/v1/email/process-reply
        const aiEngineUrl = env.ai.engineUrl.replace(/\/chat\/?$/, '/');

        try {
            const response = await fetch(`${aiEngineUrl}email/process-reply`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    raw_email_body: rawBody,
                    case_number: caseNumber,
                }),
            });

            if (!response.ok) {
                const errorText = await response.text();
                serviceLogger.error(
                    { status: response.status, error: errorText },
                    'AI Engine email processing failed'
                );
                // Fall back to basic extraction
                return this.fallbackExtraction(rawBody);
            }

            const result = (await response.json()) as AIEmailProcessingResponse;
            return result;
        } catch (error) {
            serviceLogger.error({ error }, 'Failed to call AI Engine for email processing');
            // Fall back to basic extraction
            return this.fallbackExtraction(rawBody);
        }
    }

    private fallbackExtraction(body: string): AIEmailProcessingResponse {
        // Basic fallback extraction if AI is unavailable
        let text = body.replace(/<[^>]*>/g, ' ');
        text = text
            .replace(/&nbsp;/g, ' ')
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/\s+/g, ' ')
            .trim();

        // Cut at common separators
        const separatorMatch = text.match(/On .+wrote:|From:.*@|---.*Original/i);
        if (separatorMatch && separatorMatch.index) {
            text = text.substring(0, separatorMatch.index).trim();
        }

        // Remove warning patterns
        text = text.replace(/⚠.*?organization\s*/gi, '').trim();

        return {
            action: EmailAction.REPLY_TO_CUSTOMER,
            content: text,
            escalation_reason: null,
            confidence: 0.5,
            timestamp: new Date().toISOString(),
        };
    }

    private async handleReplyToCustomer(
        caseData: Case,
        conversation: Conversation,
        content: string,
        attachments: ProcessedAttachment[] = []
    ): Promise<string> {
        const hasAttachments = attachments.length > 0;
        const messageType = hasAttachments ? MessageType.DOCUMENT : MessageType.TEXT;

        // Store the agent's reply as a message
        const message = await Message.create({
            conversationId: conversation.id,
            senderType: SenderType.AGENT,
            senderId: caseData.assignedTo,
            messageType,
            content,
            isInternalNote: false,
        });

        // Link attachments to the message
        for (const attachment of attachments) {
            try {
                await attachmentIngestionService.linkToMessage(attachment.id, message.id);
            } catch (error) {
                serviceLogger.error(
                    { error, attachmentId: attachment.id, messageId: message.id },
                    'Failed to link attachment to message'
                );
            }
        }

        // Trigger takeover and update email reply timestamp (for 8-hour inactivity timer)
        if (caseData.assignedTo) {
            try {
                // Only takeover if not already in handover mode
                if (!caseData.humanHandover) {
                    await caseService.takeoverCase(caseData.id, caseData.assignedTo);
                    serviceLogger.info(
                        { caseId: caseData.id, agentId: caseData.assignedTo },
                        'Takeover triggered via email reply'
                    );
                }

                // Always update lastAgentEmailReplyAt to reset the 8-hour timer
                await caseRepository.update(caseData.id, {
                    lastAgentEmailReplyAt: new Date(),
                });
                serviceLogger.info(
                    { caseId: caseData.id },
                    'Updated lastAgentEmailReplyAt for inactivity timer'
                );
            } catch (takeoverError) {
                serviceLogger.error(
                    { error: takeoverError, caseId: caseData.id },
                    'Failed to trigger takeover via email'
                );
            }
        }

        // Route reply to customer via their original channel
        await this.routeToCustomer(caseData, conversation, content, attachments);

        return message.id;
    }

    private async extractAttachments(
        client: Client,
        userEmail: string,
        emailId: string,
        caseId: string,
        assignedTo: string | null
    ): Promise<ProcessedAttachment[]> {
        const processedAttachments: ProcessedAttachment[] = [];

        try {
            const response = await client
                .api(`/users/${userEmail}/messages/${emailId}/attachments`)
                .get();

            const attachments: GraphAttachment[] = response.value || [];
            serviceLogger.info({ emailId, count: attachments.length }, 'Found email attachments');

            for (const att of attachments) {
                if (att['@odata.type'] !== '#microsoft.graph.fileAttachment') {
                    continue;
                }

                if (!att.contentBytes) {
                    serviceLogger.warn(
                        { attachmentId: att.id, name: att.name },
                        'Attachment has no content'
                    );
                    continue;
                }

                const fileBuffer = Buffer.from(att.contentBytes, 'base64');

                const result = await attachmentIngestionService.ingest({
                    file: fileBuffer,
                    fileName: att.name,
                    mimeType: att.contentType,
                    sizeBytes: att.size,
                    channel: AttachmentSourceChannel.EMAIL,
                    caseId,
                    uploadedByType: UploaderType.AGENT,
                    uploadedById: assignedTo || undefined,
                });

                if (result.success && result.attachmentId) {
                    processedAttachments.push({
                        id: result.attachmentId,
                        fileName: att.name,
                        mimeType: att.contentType,
                        sizeBytes: att.size,
                        downloadUrl: result.downloadUrl || '',
                    });
                    serviceLogger.info(
                        { attachmentId: result.attachmentId, fileName: att.name },
                        'Email attachment ingested'
                    );
                } else {
                    serviceLogger.warn(
                        { fileName: att.name, error: result.error },
                        'Failed to ingest email attachment'
                    );
                }
            }
        } catch (error) {
            serviceLogger.error({ error, emailId }, 'Failed to extract email attachments');
        }

        return processedAttachments;
    }

    private async handleEscalation(
        caseData: Case,
        conversation: Conversation,
        content: string,
        escalationReason: string | null
    ): Promise<void> {
        const reason = escalationReason || content;

        // Add a note about the escalation
        await Message.create({
            conversationId: conversation.id,
            senderType: SenderType.AGENT,
            senderId: caseData.assignedTo,
            messageType: MessageType.TEXT,
            content: `[Escalation requested via email] ${reason}`,
            isInternalNote: true,
        });

        // Escalate the case to GRO
        if (caseData.assignedTo) {
            const escalateDto: EscalateCaseDto = {
                reason,
                escalateTo: 'GRO',
            };
            await caseService.escalateCase(caseData.id, escalateDto, caseData.assignedTo);
        }
    }

    private async handleInternalNote(
        caseData: Case,
        conversation: Conversation,
        content: string
    ): Promise<void> {
        // Add as internal note (not visible to customer)
        await Message.create({
            conversationId: conversation.id,
            senderType: SenderType.AGENT,
            senderId: caseData.assignedTo,
            messageType: MessageType.TEXT,
            content,
            isInternalNote: true,
        });
    }

    private async handleCloseCase(
        caseData: Case,
        conversation: Conversation,
        content: string
    ): Promise<void> {
        // Add a closing note
        await Message.create({
            conversationId: conversation.id,
            senderType: SenderType.AGENT,
            senderId: caseData.assignedTo,
            messageType: MessageType.TEXT,
            content: `[Case closed via email] ${content}`,
            isInternalNote: true,
        });

        // Close the case
        if (caseData.assignedTo) {
            await caseService.resolveCase(
                caseData.id,
                {
                    resolutionSummary: content,
                    resolutionAction: 'Resolved via email',
                },
                caseData.assignedTo
            );
        }
    }

    private async markAsRead(client: Client, userEmail: string, messageId: string): Promise<void> {
        try {
            await client.api(`/users/${userEmail}/messages/${messageId}`).patch({ isRead: true });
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

    private async routeToCustomer(
        caseData: Case,
        conversation: Conversation,
        content: string,
        attachments: ProcessedAttachment[] = []
    ): Promise<void> {
        try {
            const hasAttachments = attachments.length > 0;
            const outboundAttachments = hasAttachments
                ? attachments.map((a) => ({
                      type: 'document' as const,
                      url: a.downloadUrl,
                      fileName: a.fileName,
                      mimeType: a.mimeType,
                  }))
                : undefined;

            serviceLogger.info(
                {
                    caseNumber: caseData.caseNumber,
                    channel: caseData.channel,
                    conversationId: conversation.id,
                    attachmentCount: attachments.length,
                    attachmentDetails: attachments.map((a) => ({
                        id: a.id,
                        fileName: a.fileName,
                        url: a.downloadUrl,
                    })),
                    outboundAttachments,
                },
                'Routing reply to customer with attachments'
            );

            await channelRouter.routeOutbound({
                channel: caseData.channel,
                conversationId: conversation.id,
                recipientIdentifier: caseData.customerMobile,
                content,
                senderType: SenderType.AGENT,
                messageType: hasAttachments ? MessageType.DOCUMENT : MessageType.TEXT,
                metadata: {
                    caseId: caseData.id,
                    attachments: outboundAttachments,
                },
            });

            serviceLogger.info(
                {
                    caseNumber: caseData.caseNumber,
                    channel: caseData.channel,
                    attachmentCount: attachments.length,
                },
                'Reply routed to customer successfully'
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
