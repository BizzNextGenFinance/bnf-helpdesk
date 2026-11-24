import axios, { AxiosInstance } from 'axios';
import logger from '../../common/logger';
import { env } from '../../common/config';
import { ISmsProvider, SmsPayload, NotificationResult } from '../../types/notification';

const providerLogger = logger.child({ context: 'twilio-provider' });

export class TwilioProvider implements ISmsProvider {
    readonly name = 'twilio';
    private client: AxiosInstance;
    private accountSid: string;
    private authToken: string;
    private phoneNumber: string;

    constructor() {
        this.accountSid = env.notification.sms.twilio.accountSid || '';
        this.authToken = env.notification.sms.twilio.authToken || '';
        this.phoneNumber = env.notification.sms.twilio.phoneNumber || '';

        const auth = Buffer.from(`${this.accountSid}:${this.authToken}`).toString('base64');

        this.client = axios.create({
            baseURL: `https://api.twilio.com/2010-04-01/Accounts/${this.accountSid}`,
            timeout: 30000,
            headers: {
                Authorization: `Basic ${auth}`,
                'Content-Type': 'application/x-www-form-urlencoded',
            },
        });
    }

    async send(payload: SmsPayload): Promise<NotificationResult> {
        const startTime = Date.now();

        try {
            if (!this.accountSid || !this.authToken || !this.phoneNumber) {
                throw new Error('Twilio credentials not configured');
            }

            const mobile = this.formatMobile(payload.to);

            const params = new URLSearchParams();
            params.append('To', mobile);
            params.append('From', this.phoneNumber);
            params.append('Body', payload.message);

            const response = await this.client.post('/Messages.json', params);

            const latency = Date.now() - startTime;
            providerLogger.info(
                { mobile: this.maskMobile(mobile), latency, sid: response.data?.sid },
                'SMS sent via Twilio'
            );

            if (response.data?.sid) {
                return {
                    success: true,
                    messageId: response.data.sid,
                    externalId: response.data.sid,
                    timestamp: new Date(),
                };
            }

            return {
                success: false,
                error: response.data?.message || 'Unknown error from Twilio',
                errorCode: response.data?.code?.toString(),
                timestamp: new Date(),
            };
        } catch (error) {
            const latency = Date.now() - startTime;
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';

            providerLogger.error(
                { error: errorMessage, mobile: this.maskMobile(payload.to), latency },
                'Twilio send failed'
            );

            return {
                success: false,
                error: errorMessage,
                errorCode: 'AE-NOTIF005',
                timestamp: new Date(),
            };
        }
    }

    async checkHealth(): Promise<boolean> {
        try {
            if (!this.accountSid || !this.authToken) {
                return false;
            }
            const response = await this.client.get('.json');
            return response.status === 200;
        } catch {
            return false;
        }
    }

    private formatMobile(mobile: string): string {
        let cleaned = mobile.replace(/\D/g, '');
        if (!cleaned.startsWith('91') && cleaned.length === 10) {
            cleaned = '91' + cleaned;
        }
        return '+' + cleaned;
    }

    private maskMobile(mobile: string): string {
        if (mobile.length < 4) return '****';
        return mobile.substring(0, 2) + '****' + mobile.substring(mobile.length - 2);
    }
}
