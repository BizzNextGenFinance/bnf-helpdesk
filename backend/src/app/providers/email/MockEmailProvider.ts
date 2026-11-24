import { v4 as uuidv4 } from 'uuid';
import logger from '../../common/logger';
import { IEmailProvider, EmailPayload, NotificationResult } from '../../types/notification';

const providerLogger = logger.child({ context: 'mock-email-provider' });

export class MockEmailProvider implements IEmailProvider {
    readonly name = 'mock';
    private failureRate = 0;
    private sentEmails: Array<EmailPayload & { messageId: string; sentAt: Date }> = [];

    constructor(options?: { failureRate?: number }) {
        this.failureRate = options?.failureRate || 0;
    }

    async send(payload: EmailPayload): Promise<NotificationResult> {
        const delay = Math.random() * 300 + 50;
        await new Promise((resolve) => setTimeout(resolve, delay));

        const shouldFail = Math.random() < this.failureRate;

        if (shouldFail) {
            providerLogger.warn(
                { email: this.maskEmail(payload.to), subject: payload.subject },
                'Mock email delivery simulated failure'
            );

            return {
                success: false,
                error: 'Simulated failure',
                errorCode: 'MOCK_FAILURE',
                timestamp: new Date(),
            };
        }

        const messageId = `mock_email_${uuidv4()}`;

        this.sentEmails.push({
            ...payload,
            messageId,
            sentAt: new Date(),
        });

        providerLogger.info(
            {
                email: this.maskEmail(payload.to),
                messageId,
                subject: payload.subject,
                bodyLength: payload.body.length,
                hasHtml: !!payload.htmlBody,
                attachments: payload.attachments?.length || 0,
            },
            'Mock email sent successfully'
        );

        return {
            success: true,
            messageId,
            externalId: messageId,
            timestamp: new Date(),
        };
    }

    async checkHealth(): Promise<boolean> {
        return true;
    }

    setFailureRate(rate: number): void {
        this.failureRate = Math.max(0, Math.min(1, rate));
    }

    getSentEmails(): Array<EmailPayload & { messageId: string; sentAt: Date }> {
        return [...this.sentEmails];
    }

    clearSentEmails(): void {
        this.sentEmails = [];
    }

    private maskEmail(email: string): string {
        const [localPart, domain] = email.split('@');
        if (!localPart || !domain) return '****';
        const maskedLocal = localPart.length > 2 ? localPart.substring(0, 2) + '****' : '****';
        return `${maskedLocal}@${domain}`;
    }
}
