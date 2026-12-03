import { SNSClient, PublishCommand, GetSMSAttributesCommand } from '@aws-sdk/client-sns';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../../common/config';
import logger from '../../common/logger';
import { ISmsProvider, SmsPayload, NotificationResult } from '../../types/notification';

const providerLogger = logger.child({ context: 'sns-sms-provider' });

export class SnsProvider implements ISmsProvider {
    readonly name = 'aws-sns';
    private client: SNSClient;
    private senderId: string;

    constructor() {
        this.client = new SNSClient({
            region: env.aws.region,
            credentials: env.aws.accessKeyId
                ? {
                      accessKeyId: env.aws.accessKeyId,
                      secretAccessKey: env.aws.secretAccessKey!,
                      sessionToken: env.aws.sessionToken,
                  }
                : undefined,
        });
        this.senderId = env.notification.sms.sns?.senderId || 'BNFHLP';
    }

    async send(payload: SmsPayload): Promise<NotificationResult> {
        const messageId = `sns_${uuidv4()}`;

        try {
            // Format mobile number for SNS (requires E.164 format: +91XXXXXXXXXX)
            const formattedNumber = this.formatPhoneNumber(payload.to);

            const command = new PublishCommand({
                PhoneNumber: formattedNumber,
                Message: payload.message,
                MessageAttributes: {
                    'AWS.SNS.SMS.SenderID': {
                        DataType: 'String',
                        StringValue: this.senderId,
                    },
                    'AWS.SNS.SMS.SMSType': {
                        DataType: 'String',
                        StringValue: 'Transactional',
                    },
                },
            });

            const response = await this.client.send(command);

            providerLogger.info(
                {
                    mobile: this.maskMobile(payload.to),
                    messageId: response.MessageId,
                    snsMessageId: response.MessageId,
                },
                'SMS sent successfully via AWS SNS'
            );

            return {
                success: true,
                messageId,
                externalId: response.MessageId,
                timestamp: new Date(),
            };
        } catch (error) {
            const err = error as Error & { code?: string; $metadata?: { httpStatusCode?: number } };

            providerLogger.error(
                {
                    mobile: this.maskMobile(payload.to),
                    error: err.message,
                    code: err.code,
                    statusCode: err.$metadata?.httpStatusCode,
                },
                'Failed to send SMS via AWS SNS'
            );

            return {
                success: false,
                messageId,
                error: err.message,
                errorCode: err.code || 'SNS_ERROR',
                timestamp: new Date(),
            };
        }
    }

    async checkHealth(): Promise<boolean> {
        try {
            const command = new GetSMSAttributesCommand({
                attributes: ['DefaultSMSType'],
            });
            await this.client.send(command);
            return true;
        } catch (error) {
            providerLogger.error({ error }, 'SNS health check failed');
            return false;
        }
    }

    private formatPhoneNumber(mobile: string): string {
        // Remove any spaces, dashes, or other characters
        let cleaned = mobile.replace(/[^0-9+]/g, '');

        // If it starts with 0, remove it
        if (cleaned.startsWith('0')) {
            cleaned = cleaned.substring(1);
        }

        // If it doesn't start with +, assume India (+91)
        if (!cleaned.startsWith('+')) {
            // If it's a 10-digit number, add +91
            if (cleaned.length === 10) {
                cleaned = '+91' + cleaned;
            } else if (cleaned.startsWith('91') && cleaned.length === 12) {
                cleaned = '+' + cleaned;
            } else {
                // Default to +91 prefix
                cleaned = '+91' + cleaned;
            }
        }

        return cleaned;
    }

    private maskMobile(mobile: string): string {
        if (mobile.length < 4) return '****';
        return mobile.substring(0, 2) + '****' + mobile.substring(mobile.length - 2);
    }
}
