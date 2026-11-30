import { ChannelType } from '../../models/enums';
import {
    IChannelAdapter,
    OutboundMessage,
    DeliveryResult,
    UnifiedInboundMessage,
} from '../interfaces';
import logger from '../../common/logger';
import { BusinessError } from '../../common/error';

/**
 * ChannelRouter - Routes messages to appropriate channel adapters
 *
 * This is the central hub for all channel communications.
 * Core services use this to send messages without knowing channel details.
 */
class ChannelRouter {
    private adapters: Map<ChannelType, IChannelAdapter> = new Map();
    private initialized: boolean = false;

    /**
     * Register a channel adapter
     */
    registerAdapter(adapter: IChannelAdapter): void {
        if (this.adapters.has(adapter.channel)) {
            logger.warn(
                { channel: adapter.channel },
                'Overwriting existing channel adapter'
            );
        }

        this.adapters.set(adapter.channel, adapter);
        logger.info({ channel: adapter.channel }, 'Channel adapter registered');
    }

    /**
     * Unregister a channel adapter
     */
    unregisterAdapter(channel: ChannelType): void {
        this.adapters.delete(channel);
        logger.info({ channel }, 'Channel adapter unregistered');
    }

    /**
     * Get adapter for a specific channel
     */
    getAdapter(channel: ChannelType): IChannelAdapter | undefined {
        return this.adapters.get(channel);
    }

    /**
     * Check if adapter exists and is ready for a channel
     */
    isChannelReady(channel: ChannelType): boolean {
        const adapter = this.adapters.get(channel);
        return adapter ? adapter.isReady() : false;
    }

    /**
     * Get all registered channels
     */
    getRegisteredChannels(): ChannelType[] {
        return Array.from(this.adapters.keys());
    }

    /**
     * Route an outbound message to the appropriate channel adapter
     */
    async routeOutbound(message: OutboundMessage): Promise<DeliveryResult> {
        const adapter = this.adapters.get(message.channel);

        if (!adapter) {
            logger.error(
                { channel: message.channel, conversationId: message.conversationId },
                'No adapter registered for channel'
            );
            return {
                success: false,
                error: {
                    code: 'CHANNEL_NOT_CONFIGURED',
                    message: `No adapter registered for channel: ${message.channel}`,
                    retryable: false,
                },
            };
        }

        if (!adapter.isReady()) {
            logger.error(
                { channel: message.channel },
                'Channel adapter is not ready'
            );
            return {
                success: false,
                error: {
                    code: 'CHANNEL_NOT_READY',
                    message: `Channel adapter not ready: ${message.channel}`,
                    retryable: true,
                },
            };
        }

        try {
            logger.info(
                {
                    channel: message.channel,
                    conversationId: message.conversationId,
                    recipientIdentifier: message.recipientIdentifier,
                    senderType: message.senderType,
                },
                'Routing outbound message'
            );

            const result = await adapter.send(message);

            if (result.success) {
                logger.info(
                    {
                        channel: message.channel,
                        conversationId: message.conversationId,
                        externalMessageId: result.externalMessageId,
                    },
                    'Message delivered successfully'
                );
            } else {
                logger.warn(
                    {
                        channel: message.channel,
                        conversationId: message.conversationId,
                        error: result.error,
                    },
                    'Message delivery failed'
                );
            }

            return result;
        } catch (error) {
            logger.error(
                { error, channel: message.channel, conversationId: message.conversationId },
                'Error routing outbound message'
            );

            return {
                success: false,
                error: {
                    code: 'DELIVERY_ERROR',
                    message: error instanceof Error ? error.message : 'Unknown error',
                    retryable: true,
                },
            };
        }
    }

    /**
     * Route outbound message with retry logic
     */
    async routeOutboundWithRetry(
        message: OutboundMessage,
        maxRetries: number = 3,
        delayMs: number = 1000
    ): Promise<DeliveryResult> {
        let lastResult: DeliveryResult = {
            success: false,
            error: { code: 'UNKNOWN', message: 'No attempts made', retryable: false },
        };

        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            lastResult = await this.routeOutbound(message);

            if (lastResult.success) {
                return lastResult;
            }

            if (!lastResult.error?.retryable) {
                logger.info(
                    { channel: message.channel, attempt, error: lastResult.error },
                    'Error is not retryable, stopping'
                );
                return lastResult;
            }

            if (attempt < maxRetries) {
                logger.info(
                    { channel: message.channel, attempt, maxRetries, delayMs },
                    'Retrying message delivery'
                );
                await this.delay(delayMs * attempt);
            }
        }

        return lastResult;
    }

    /**
     * Broadcast message to multiple channels (useful for notifications)
     */
    async broadcast(
        messages: OutboundMessage[]
    ): Promise<Map<ChannelType, DeliveryResult>> {
        const results = new Map<ChannelType, DeliveryResult>();

        await Promise.all(
            messages.map(async (message) => {
                const result = await this.routeOutbound(message);
                results.set(message.channel, result);
            })
        );

        return results;
    }

    /**
     * Parse inbound message from a specific channel
     */
    parseInbound(channel: ChannelType, rawPayload: unknown): UnifiedInboundMessage {
        const adapter = this.adapters.get(channel);

        if (!adapter) {
            throw new BusinessError(
                `No adapter registered for channel: ${channel}`,
                'AE-CH001'
            );
        }

        return adapter.parseInbound(rawPayload);
    }

    /**
     * Verify webhook for a specific channel
     */
    verifyWebhook(channel: ChannelType, request: unknown): boolean {
        const adapter = this.adapters.get(channel);

        if (!adapter || !adapter.verifyWebhook) {
            return false;
        }

        return adapter.verifyWebhook(request as never);
    }

    /**
     * Mark router as initialized
     */
    markInitialized(): void {
        this.initialized = true;
        logger.info(
            { channels: this.getRegisteredChannels() },
            'ChannelRouter initialized'
        );
    }

    /**
     * Check if router is initialized
     */
    isInitialized(): boolean {
        return this.initialized;
    }

    /**
     * Get status of all adapters
     */
    getStatus(): Record<ChannelType, { registered: boolean; ready: boolean }> {
        const status: Record<string, { registered: boolean; ready: boolean }> = {};

        for (const channel of Object.values(ChannelType)) {
            const adapter = this.adapters.get(channel);
            status[channel] = {
                registered: !!adapter,
                ready: adapter ? adapter.isReady() : false,
            };
        }

        return status as Record<ChannelType, { registered: boolean; ready: boolean }>;
    }

    private delay(ms: number): Promise<void> {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }
}

export const channelRouter = new ChannelRouter();
