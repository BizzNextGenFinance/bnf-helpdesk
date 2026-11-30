import { Request } from 'express';
import { ChannelType, MessageType, SenderType } from '../../models/enums';

/**
 * Unified inbound message format - all channel adapters convert their
 * channel-specific payload to this format
 */
export interface UnifiedInboundMessage {
    channel: ChannelType;
    sessionId: string;
    customerIdentifier: string;
    customerName?: string;
    content: string;
    messageType: MessageType;
    timestamp: Date;
    metadata: InboundMessageMetadata;
}

export interface InboundMessageMetadata {
    externalMessageId?: string;
    replyToMessageId?: string;
    attachments?: InboundAttachment[];
    rawPayload?: unknown;
}

export interface InboundAttachment {
    type: 'image' | 'document' | 'audio' | 'video';
    url?: string;
    mimeType?: string;
    fileName?: string;
    sizeBytes?: number;
}

/**
 * Outbound message format - sent from core services to channel adapters
 */
export interface OutboundMessage {
    conversationId: string;
    messageId?: string;
    channel: ChannelType;
    recipientIdentifier: string;
    recipientName?: string;
    content: string;
    senderType: SenderType;
    senderName?: string;
    messageType: MessageType;
    metadata?: OutboundMessageMetadata;
}

export interface OutboundMessageMetadata {
    caseId?: string;
    templateId?: string;
    templateData?: Record<string, unknown>;
    attachments?: OutboundAttachment[];
    replyToMessageId?: string;
}

export interface OutboundAttachment {
    type: 'image' | 'document';
    url: string;
    fileName?: string;
    mimeType?: string;
}

/**
 * Result of sending a message through a channel
 */
export interface DeliveryResult {
    success: boolean;
    externalMessageId?: string;
    deliveredAt?: Date;
    error?: {
        code: string;
        message: string;
        retryable: boolean;
    };
}

/**
 * Channel adapter interface - implement this for each channel
 * (WhatsApp, WebChat, Email, Internal)
 */
export interface IChannelAdapter {
    /**
     * The channel type this adapter handles
     */
    readonly channel: ChannelType;

    /**
     * Parse channel-specific inbound payload to unified format
     * @param rawPayload - Raw payload from webhook/API
     * @returns Unified inbound message
     */
    parseInbound(rawPayload: unknown): UnifiedInboundMessage;

    /**
     * Send a message through this channel
     * @param message - Outbound message in unified format
     * @returns Delivery result
     */
    send(message: OutboundMessage): Promise<DeliveryResult>;

    /**
     * Format content for this specific channel (e.g., WhatsApp templates)
     * @param content - Raw content
     * @param type - Message type
     * @returns Formatted content for the channel
     */
    formatContent(content: string, type: MessageType): string;

    /**
     * Verify webhook signature (for channels that use webhooks)
     * @param request - Express request object
     * @returns True if signature is valid
     */
    verifyWebhook?(request: Request): boolean;

    /**
     * Check if this adapter is properly configured and ready
     * @returns True if adapter is ready to use
     */
    isReady(): boolean;
}

/**
 * Configuration for channel adapters
 */
export interface ChannelAdapterConfig {
    enabled: boolean;
    webhookSecret?: string;
    apiKey?: string;
    apiUrl?: string;
    timeout?: number;
    retries?: number;
}

/**
 * WebSocket event for real-time channels (WebChat, Internal)
 */
export interface ChannelWebSocketEvent {
    type: 'message' | 'typing' | 'read' | 'delivered' | 'error';
    conversationId: string;
    data: unknown;
}
