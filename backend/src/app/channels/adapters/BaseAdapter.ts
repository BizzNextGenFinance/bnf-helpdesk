import { Request } from 'express';
import { ChannelType, MessageType } from '../../models/enums';
import {
    IChannelAdapter,
    UnifiedInboundMessage,
    OutboundMessage,
    DeliveryResult,
    ChannelAdapterConfig,
} from '../interfaces';
import logger from '../../common/logger';

/**
 * Base adapter class with common functionality
 * Extend this for channel-specific implementations
 */
export abstract class BaseAdapter implements IChannelAdapter {
    abstract readonly channel: ChannelType;
    protected config: ChannelAdapterConfig;
    protected ready: boolean = false;

    constructor(config: ChannelAdapterConfig) {
        this.config = config;
        this.ready = config.enabled;
    }

    abstract parseInbound(rawPayload: unknown): UnifiedInboundMessage;
    abstract send(message: OutboundMessage): Promise<DeliveryResult>;

    formatContent(content: string, type: MessageType): string {
        return content;
    }

    verifyWebhook?(request: Request): boolean;

    isReady(): boolean {
        return this.ready && this.config.enabled;
    }

    protected setReady(ready: boolean): void {
        this.ready = ready;
        logger.info({ channel: this.channel, ready }, 'Adapter ready state changed');
    }

    protected logInbound(message: UnifiedInboundMessage): void {
        logger.info(
            {
                channel: this.channel,
                sessionId: message.sessionId,
                customerIdentifier: message.customerIdentifier,
                messageType: message.messageType,
            },
            'Inbound message received'
        );
    }

    protected logOutbound(message: OutboundMessage, result: DeliveryResult): void {
        logger.info(
            {
                channel: this.channel,
                conversationId: message.conversationId,
                recipientIdentifier: message.recipientIdentifier,
                success: result.success,
                externalMessageId: result.externalMessageId,
            },
            'Outbound message processed'
        );
    }

    protected createSuccessResult(externalMessageId?: string): DeliveryResult {
        return {
            success: true,
            externalMessageId,
            deliveredAt: new Date(),
        };
    }

    protected createErrorResult(
        code: string,
        message: string,
        retryable: boolean = true
    ): DeliveryResult {
        return {
            success: false,
            error: { code, message, retryable },
        };
    }
}
