import { v4 as uuidv4 } from 'uuid';
import logger from '../../common/logger';
import { ISmsProvider, SmsPayload, NotificationResult } from '../../types/notification';

const providerLogger = logger.child({ context: 'mock-sms-provider' });

export class MockSmsProvider implements ISmsProvider {
    readonly name = 'mock';
    private simulatedBalance = 1000;
    private failureRate = 0;

    constructor(options?: { failureRate?: number }) {
        this.failureRate = options?.failureRate || 0;
    }

    async send(payload: SmsPayload): Promise<NotificationResult> {
        const delay = Math.random() * 500 + 100;
        await new Promise((resolve) => setTimeout(resolve, delay));

        const shouldFail = Math.random() < this.failureRate;

        if (shouldFail) {
            providerLogger.warn(
                { mobile: this.maskMobile(payload.to) },
                'Mock SMS delivery simulated failure'
            );

            return {
                success: false,
                error: 'Simulated failure',
                errorCode: 'MOCK_FAILURE',
                timestamp: new Date(),
            };
        }

        const messageId = `mock_${uuidv4()}`;

        providerLogger.info(
            {
                mobile: this.maskMobile(payload.to),
                messageId,
                messageLength: payload.message.length,
            },
            'Mock SMS sent successfully'
        );

        this.simulatedBalance -= 0.25;

        return {
            success: true,
            messageId,
            externalId: messageId,
            timestamp: new Date(),
        };
    }

    async getBalance(): Promise<number> {
        return this.simulatedBalance;
    }

    async checkHealth(): Promise<boolean> {
        return true;
    }

    setFailureRate(rate: number): void {
        this.failureRate = Math.max(0, Math.min(1, rate));
    }

    private maskMobile(mobile: string): string {
        if (mobile.length < 4) return '****';
        return mobile.substring(0, 2) + '****' + mobile.substring(mobile.length - 2);
    }
}
