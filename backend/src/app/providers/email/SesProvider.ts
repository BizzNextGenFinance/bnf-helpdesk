import { SESClient, SendEmailCommand, SendRawEmailCommand } from '@aws-sdk/client-ses';
import logger from '../../common/logger';
import { env } from '../../common/config';
import { IEmailProvider, EmailPayload, NotificationResult } from '../../types/notification';

const providerLogger = logger.child({ context: 'ses-provider' });

export class SesProvider implements IEmailProvider {
    readonly name = 'ses';
    private client: SESClient;
    private fromEmail: string;
    private fromName: string;

    constructor() {
        const sesConfig = env.notification.email.ses;

        this.client = new SESClient({
            region: sesConfig.region,
            ...(env.aws.accessKeyId &&
                env.aws.secretAccessKey && {
                    credentials: {
                        accessKeyId: env.aws.accessKeyId,
                        secretAccessKey: env.aws.secretAccessKey,
                    },
                }),
        });

        this.fromEmail = sesConfig.fromEmail;
        this.fromName = sesConfig.fromName;
    }

    async send(payload: EmailPayload): Promise<NotificationResult> {
        const startTime = Date.now();

        try {
            const fromAddress = `${this.fromName} <${this.fromEmail}>`;

            // Use raw email for attachments, email threading, or custom Message-ID
            if (
                payload.attachments?.length ||
                payload.inReplyTo ||
                payload.references ||
                payload.messageId
            ) {
                return this.sendRawEmail(payload, fromAddress);
            }

            const command = new SendEmailCommand({
                Source: fromAddress,
                Destination: {
                    ToAddresses: [payload.to],
                },
                Message: {
                    Subject: {
                        Data: payload.subject,
                        Charset: 'UTF-8',
                    },
                    Body: {
                        ...(payload.htmlBody && {
                            Html: {
                                Data: payload.htmlBody,
                                Charset: 'UTF-8',
                            },
                        }),
                        Text: {
                            Data: payload.body,
                            Charset: 'UTF-8',
                        },
                    },
                },
                ...(payload.replyTo && {
                    ReplyToAddresses: [payload.replyTo],
                }),
            });

            const response = await this.client.send(command);

            const latency = Date.now() - startTime;
            providerLogger.info(
                { email: this.maskEmail(payload.to), latency, messageId: response.MessageId },
                'Email sent via SES'
            );

            return {
                success: true,
                messageId: response.MessageId,
                externalId: response.MessageId,
                timestamp: new Date(),
            };
        } catch (error) {
            const latency = Date.now() - startTime;
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';

            providerLogger.error(
                { error: errorMessage, email: this.maskEmail(payload.to), latency },
                'SES send failed'
            );

            return {
                success: false,
                error: errorMessage,
                errorCode: 'AE-NOTIF006',
                timestamp: new Date(),
            };
        }
    }

    private async sendRawEmail(
        payload: EmailPayload,
        fromAddress: string
    ): Promise<NotificationResult> {
        const startTime = Date.now();

        try {
            const boundary = `----=_Part_${Date.now()}`;
            const rawMessage = this.buildRawMessage(payload, fromAddress, boundary);

            const command = new SendRawEmailCommand({
                RawMessage: {
                    Data: Buffer.from(rawMessage),
                },
            });

            const response = await this.client.send(command);

            const latency = Date.now() - startTime;
            providerLogger.info(
                {
                    email: this.maskEmail(payload.to),
                    latency,
                    messageId: response.MessageId,
                    attachments: payload.attachments?.length || 0,
                },
                'Email with attachments sent via SES'
            );

            return {
                success: true,
                messageId: response.MessageId,
                externalId: response.MessageId,
                timestamp: new Date(),
            };
        } catch (error) {
            const latency = Date.now() - startTime;
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';

            providerLogger.error(
                { error: errorMessage, email: this.maskEmail(payload.to), latency },
                'SES raw email send failed'
            );

            return {
                success: false,
                error: errorMessage,
                errorCode: 'AE-NOTIF006',
                timestamp: new Date(),
            };
        }
    }

    private buildRawMessage(payload: EmailPayload, fromAddress: string, boundary: string): string {
        let message = '';
        message += `From: ${fromAddress}\n`;
        message += `To: ${payload.to}\n`;
        message += `Subject: ${payload.subject}\n`;
        if (payload.messageId) {
            message += `Message-ID: ${payload.messageId}\n`;
        }
        if (payload.replyTo) {
            message += `Reply-To: ${payload.replyTo}\n`;
        }
        if (payload.inReplyTo) {
            message += `In-Reply-To: ${payload.inReplyTo}\n`;
        }
        if (payload.references) {
            message += `References: ${payload.references}\n`;
        }
        message += `MIME-Version: 1.0\n`;
        message += `Content-Type: multipart/mixed; boundary="${boundary}"\n\n`;

        message += `--${boundary}\n`;
        if (payload.htmlBody) {
            message += `Content-Type: text/html; charset=UTF-8\n\n`;
            message += `${payload.htmlBody}\n\n`;
        } else {
            message += `Content-Type: text/plain; charset=UTF-8\n\n`;
            message += `${payload.body}\n\n`;
        }

        for (const attachment of payload.attachments || []) {
            const content =
                typeof attachment.content === 'string'
                    ? attachment.content
                    : attachment.content.toString('base64');

            message += `--${boundary}\n`;
            message += `Content-Type: ${attachment.contentType}; name="${attachment.filename}"\n`;
            message += `Content-Disposition: attachment; filename="${attachment.filename}"\n`;
            message += `Content-Transfer-Encoding: base64\n\n`;
            message += `${content}\n\n`;
        }

        message += `--${boundary}--`;

        return message;
    }

    async checkHealth(): Promise<boolean> {
        try {
            const command = new SendEmailCommand({
                Source: this.fromEmail,
                Destination: { ToAddresses: [] },
                Message: {
                    Subject: { Data: 'Health Check' },
                    Body: { Text: { Data: 'Health Check' } },
                },
            });

            await this.client.send(command).catch((err) => {
                if (err.name === 'MessageRejected' || err.name === 'ValidationError') {
                    return true;
                }
                throw err;
            });

            return true;
        } catch (error) {
            const err = error as Error;
            if (err.name === 'MessageRejected' || err.name === 'ValidationError') {
                return true;
            }
            providerLogger.error({ error: err.message }, 'SES health check failed');
            return false;
        }
    }

    private maskEmail(email: string): string {
        const [localPart, domain] = email.split('@');
        if (!localPart || !domain) return '****';
        const maskedLocal = localPart.length > 2 ? localPart.substring(0, 2) + '****' : '****';
        return `${maskedLocal}@${domain}`;
    }
}
