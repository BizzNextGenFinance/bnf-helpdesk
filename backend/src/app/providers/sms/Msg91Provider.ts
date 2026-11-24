import axios, { AxiosInstance } from 'axios';
import logger from '../../common/logger';
import { env } from '../../common/config';
import { ISmsProvider, SmsPayload, NotificationResult } from '../../types/notification';

const providerLogger = logger.child({ context: 'msg91-provider' });

export class Msg91Provider implements ISmsProvider {
    readonly name = 'msg91';
    private client: AxiosInstance;
    private authKey: string;
    private senderId: string;
    private route: string;

    constructor() {
        this.authKey = env.notification.sms.msg91.authKey || '';
        this.senderId = env.notification.sms.msg91.senderId;
        this.route = env.notification.sms.msg91.route;

        this.client = axios.create({
            baseURL: 'https://api.msg91.com/api/v5',
            timeout: 30000,
            headers: {
                'Content-Type': 'application/json',
                authkey: this.authKey,
            },
        });
    }

    async send(payload: SmsPayload): Promise<NotificationResult> {
        const startTime = Date.now();

        try {
            if (!this.authKey) {
                throw new Error('MSG91 auth key not configured');
            }

            const mobile = this.formatMobile(payload.to);

            const requestBody = {
                sender: this.senderId,
                route: this.route,
                country: '91',
                sms: [
                    {
                        message: payload.message,
                        to: [mobile],
                    },
                ],
                ...(payload.dltTemplateId && { DLT_TE_ID: payload.dltTemplateId }),
            };

            const response = await this.client.post('/flow/', requestBody);

            const latency = Date.now() - startTime;
            providerLogger.info(
                { mobile: this.maskMobile(mobile), latency, requestId: response.data?.request_id },
                'SMS sent via MSG91'
            );

            if (response.data?.type === 'success') {
                return {
                    success: true,
                    messageId: response.data.request_id,
                    externalId: response.data.request_id,
                    timestamp: new Date(),
                };
            }

            return {
                success: false,
                error: response.data?.message || 'Unknown error from MSG91',
                errorCode: response.data?.code,
                timestamp: new Date(),
            };
        } catch (error) {
            const latency = Date.now() - startTime;
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';

            providerLogger.error(
                { error: errorMessage, mobile: this.maskMobile(payload.to), latency },
                'MSG91 send failed'
            );

            return {
                success: false,
                error: errorMessage,
                errorCode: 'AE-NOTIF005',
                timestamp: new Date(),
            };
        }
    }

    async getBalance(): Promise<number> {
        try {
            const response = await this.client.get('/balance.php', {
                params: { authkey: this.authKey, type: 1 },
            });
            return parseFloat(response.data) || 0;
        } catch (error) {
            providerLogger.error({ error }, 'Failed to get MSG91 balance');
            return 0;
        }
    }

    async checkHealth(): Promise<boolean> {
        try {
            if (!this.authKey) {
                return false;
            }
            const balance = await this.getBalance();
            return balance >= 0;
        } catch {
            return false;
        }
    }

    private formatMobile(mobile: string): string {
        let cleaned = mobile.replace(/\D/g, '');
        if (cleaned.startsWith('91') && cleaned.length === 12) {
            cleaned = cleaned.substring(2);
        }
        if (cleaned.startsWith('0') && cleaned.length === 11) {
            cleaned = cleaned.substring(1);
        }
        return cleaned;
    }

    private maskMobile(mobile: string): string {
        if (mobile.length < 4) return '****';
        return mobile.substring(0, 2) + '****' + mobile.substring(mobile.length - 2);
    }
}
