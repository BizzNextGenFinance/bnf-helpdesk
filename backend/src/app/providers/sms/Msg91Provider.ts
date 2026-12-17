import axios, { AxiosInstance, AxiosError } from 'axios';
import { v4 as uuidv4 } from 'uuid';
import logger from '../../common/logger';
import { env } from '../../common/config';
import { ISmsProvider, SmsPayload, NotificationResult } from '../../types/notification';

const providerLogger = logger.child({ context: 'msg91-provider' });

interface Msg91SendResponse {
    type: 'success' | 'error';
    message: string;
    request_id?: string;
    code?: string;
}

interface Msg91ErrorResponse {
    message?: string;
    code?: string;
    type?: string;
}

export class Msg91Provider implements ISmsProvider {
    readonly name = 'msg91';
    private client: AxiosInstance;
    private authKey: string;
    private senderId: string;
    private route: string;
    private dltTeId?: string;

    constructor() {
        this.authKey = env.notification.sms.msg91.authKey || '';
        this.senderId = env.notification.sms.msg91.senderId;
        this.route = env.notification.sms.msg91.route;
        this.dltTeId = env.notification.sms.msg91.dltTeId;

        this.client = axios.create({
            baseURL: 'https://control.msg91.com/api/v5',
            timeout: 30000,
            headers: {
                'Content-Type': 'application/json',
                authkey: this.authKey,
            },
        });

        providerLogger.info(
            {
                senderId: this.senderId,
                route: this.route,
                hasDltTemplate: !!this.dltTeId,
                hasAuthKey: !!this.authKey,
            },
            'MSG91 provider initialized'
        );
    }

    async send(payload: SmsPayload): Promise<NotificationResult> {
        const messageId = `msg91_${uuidv4()}`;
        const startTime = Date.now();

        try {
            if (!this.authKey) {
                throw new Error('MSG91 auth key not configured');
            }

            const mobile = this.formatMobile(payload.to);
            const dltTemplateId = payload.dltTemplateId || this.dltTeId;

            // Use MSG91 Send SMS API (JSON format)
            // Docs: https://docs.msg91.com/reference/send-sms
            // Note: /flow/ endpoint requires MSG91 template_id, so we use /api/v2/sendsms for custom messages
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
                // DLT Template ID is mandatory for India
                DLT_TE_ID: dltTemplateId,
            };

            providerLogger.debug(
                {
                    mobile: this.maskMobile(mobile),
                    messageLength: payload.message.length,
                    dltTemplateId,
                },
                'Sending SMS via MSG91'
            );

            // Use MSG91 API for custom messages with DLT template
            const response = await axios.post<Msg91SendResponse>(
                'https://api.msg91.com/api/v2/sendsms',
                requestBody,
                {
                    headers: {
                        'Content-Type': 'application/json',
                        authkey: this.authKey,
                    },
                    timeout: 30000,
                }
            );
            const latency = Date.now() - startTime;

            if (response.data?.type === 'success') {
                providerLogger.info(
                    {
                        mobile: this.maskMobile(mobile),
                        latency,
                        requestId: response.data.request_id,
                        messageId,
                    },
                    'SMS sent successfully via MSG91'
                );

                return {
                    success: true,
                    messageId,
                    externalId: response.data.request_id,
                    timestamp: new Date(),
                };
            }

            // MSG91 returned error in response body
            providerLogger.warn(
                {
                    mobile: this.maskMobile(mobile),
                    latency,
                    response: response.data,
                },
                'MSG91 returned error response'
            );

            return {
                success: false,
                messageId,
                error: response.data?.message || 'Unknown error from MSG91',
                errorCode: response.data?.code || 'MSG91_ERROR',
                timestamp: new Date(),
            };
        } catch (error) {
            const latency = Date.now() - startTime;
            const axiosError = error as AxiosError<Msg91ErrorResponse>;

            let errorMessage = 'Unknown error';
            let errorCode = 'MSG91_ERROR';

            if (axiosError.response) {
                // MSG91 returned an error response
                errorMessage = axiosError.response.data?.message || axiosError.message;
                errorCode = axiosError.response.data?.code || `HTTP_${axiosError.response.status}`;
            } else if (axiosError.request) {
                // Network error
                errorMessage = 'Network error - could not reach MSG91';
                errorCode = 'NETWORK_ERROR';
            } else {
                errorMessage = error instanceof Error ? error.message : 'Unknown error';
            }

            providerLogger.error(
                {
                    mobile: this.maskMobile(payload.to),
                    latency,
                    error: errorMessage,
                    errorCode,
                    statusCode: axiosError.response?.status,
                },
                'Failed to send SMS via MSG91'
            );

            return {
                success: false,
                messageId,
                error: errorMessage,
                errorCode,
                timestamp: new Date(),
            };
        }
    }

    async sendOtp(mobile: string, otp: string, name: string): Promise<NotificationResult> {
        const otpTemplateId = env.notification.sms.msg91.otpTemplateId;

        // If we have an OTP-specific template, use it
        // Otherwise fall back to regular send with the OTP message
        // Message must match DLT template exactly (including line breaks)
        const message = `Dear ${name},\n${otp} is your Business NextGen Finance (BNF) OTP for mobile number verification.\nPlease do not share it with anyone.`;

        return this.send({
            to: mobile,
            message,
            dltTemplateId: otpTemplateId || this.dltTeId,
        });
    }

    async getBalance(): Promise<number> {
        try {
            if (!this.authKey) {
                return -1;
            }

            const response = await axios.get('https://api.msg91.com/api/balance.php', {
                params: {
                    authkey: this.authKey,
                    type: 1, // 1 = Transactional
                },
                timeout: 10000,
            });

            const balance = parseFloat(response.data);
            if (isNaN(balance)) {
                providerLogger.warn(
                    { response: response.data },
                    'Invalid balance response from MSG91'
                );
                return -1;
            }

            return balance;
        } catch (error) {
            providerLogger.error({ error }, 'Failed to get MSG91 balance');
            return -1;
        }
    }

    async checkHealth(): Promise<boolean> {
        try {
            if (!this.authKey) {
                providerLogger.warn('MSG91 auth key not configured');
                return false;
            }

            const balance = await this.getBalance();
            const isHealthy = balance >= 0;

            providerLogger.debug({ balance, isHealthy }, 'MSG91 health check');
            return isHealthy;
        } catch (error) {
            providerLogger.error({ error }, 'MSG91 health check failed');
            return false;
        }
    }

    private formatMobile(mobile: string): string {
        // Remove all non-digit characters
        let cleaned = mobile.replace(/\D/g, '');

        // Remove leading +91 or 91 if present (MSG91 expects 10-digit number for India)
        if (cleaned.startsWith('91') && cleaned.length === 12) {
            cleaned = cleaned.substring(2);
        }

        // Remove leading 0 if present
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
