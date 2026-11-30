import { ChannelType, MessageType, SenderType } from '../../models/enums';
import {
    IChannelAdapter,
    UnifiedInboundMessage,
    OutboundMessage,
    DeliveryResult,
    ChannelAdapterConfig,
} from '../interfaces';
import { BaseAdapter } from './BaseAdapter';
import { socketService } from '../../services/SocketService';
import { ChatMessageEvent } from '../../websocket/types';
import logger from '../../common/logger';

/**
 * Internal message payload from Employee Portal
 */
export interface InternalInboundPayload {
    caseId: string;
    conversationId: string;
    userId: string;
    userName: string;
    content: string;
    messageType?: MessageType;
    isInternal?: boolean;
}

/**
 * InternalAdapter - Handles Employee Portal communication
 *
 * This adapter wraps the existing SocketService to fit the channel adapter pattern.
 * Used for Agent, GRO, and Admin communication within the portal.
 */
export class InternalAdapter extends BaseAdapter {
    readonly channel = ChannelType.EMPLOYEE_PORTAL;

    constructor(config: ChannelAdapterConfig) {
        super(config);
    }

    /**
     * Check if adapter is ready (SocketService is initialized)
     */
    isReady(): boolean {
        return this.config.enabled && socketService.isInitialized();
    }

    /**
     * Parse inbound message from Employee Portal
     * Note: Internal messages typically come through WebSocket handlers,
     * this is primarily for consistency with the adapter pattern
     */
    parseInbound(rawPayload: unknown): UnifiedInboundMessage {
        const payload = rawPayload as InternalInboundPayload;

        const message: UnifiedInboundMessage = {
            channel: ChannelType.EMPLOYEE_PORTAL,
            sessionId: payload.conversationId,
            customerIdentifier: payload.userId,
            customerName: payload.userName,
            content: payload.content,
            messageType: payload.messageType || MessageType.TEXT,
            timestamp: new Date(),
            metadata: {
                rawPayload: payload,
            },
        };

        this.logInbound(message);
        return message;
    }

    /**
     * Send message via Employee Portal WebSocket
     * Routes to the case room so all participants see it
     */
    async send(message: OutboundMessage): Promise<DeliveryResult> {
        if (!socketService.isInitialized()) {
            return this.createErrorResult(
                'INTERNAL_NOT_INITIALIZED',
                'Internal WebSocket not initialized',
                true
            );
        }

        try {
            const caseId = message.metadata?.caseId as string;
            if (!caseId) {
                return this.createErrorResult(
                    'MISSING_CASE_ID',
                    'Case ID is required for internal channel',
                    false
                );
            }

            const chatEvent: ChatMessageEvent = {
                id: message.messageId || '',
                caseId,
                conversationId: message.conversationId,
                content: message.content,
                type: message.messageType,
                sender: {
                    id: null,
                    name: message.senderName || this.getSenderDisplayName(message.senderType),
                    type: message.senderType,
                },
                isInternal: false,
                createdAt: new Date(),
            };

            socketService.sendChatMessage(caseId, chatEvent);

            const result = this.createSuccessResult(message.messageId);
            this.logOutbound(message, result);

            return result;
        } catch (error) {
            logger.error(
                { error, conversationId: message.conversationId },
                'Internal send failed'
            );
            return this.createErrorResult(
                'INTERNAL_SEND_FAILED',
                error instanceof Error ? error.message : 'Unknown error',
                true
            );
        }
    }

    /**
     * Send typing indicator
     */
    sendTypingIndicator(
        caseId: string,
        conversationId: string,
        userId: string,
        userName: string,
        isTyping: boolean
    ): void {
        socketService.sendTypingIndicator(caseId, {
            caseId,
            conversationId,
            userId,
            userName,
            isTyping,
        });
    }

    /**
     * Notify case room about new message
     * Wrapper for existing socketService.notifyNewMessage
     */
    notifyNewMessage(
        caseId: string,
        message: {
            id: string;
            caseId: string;
            conversationId: string;
            senderType: string;
            senderId: string;
            senderName: string | null;
            content: string;
            isInternal: boolean;
            attachment?: {
                id: string;
                fileName: string;
                originalName: string;
                mimeType: string;
                sizeBytes: number;
                downloadUrl: string;
            } | null;
            createdAt: Date;
        }
    ): void {
        socketService.notifyNewMessage(caseId, message);
    }

    /**
     * Send AI response to case room
     */
    sendAIResponse(
        caseId: string,
        conversationId: string,
        messageId: string,
        content: string,
        options?: {
            isComplete?: boolean;
            intent?: string;
            confidence?: number;
            requiresHandover?: boolean;
            handoverReason?: string;
        }
    ): void {
        socketService.sendAIResponse(caseId, {
            caseId,
            conversationId,
            messageId,
            content,
            isComplete: options?.isComplete ?? true,
            intent: options?.intent,
            confidence: options?.confidence,
            requiresHandover: options?.requiresHandover,
            handoverReason: options?.handoverReason,
        });
    }

    private getSenderDisplayName(senderType: SenderType): string {
        switch (senderType) {
            case SenderType.AI:
                return 'AI Assistant';
            case SenderType.SYSTEM:
                return 'System';
            case SenderType.AGENT:
                return 'Support Agent';
            case SenderType.CUSTOMER:
                return 'Customer';
            default:
                return 'Unknown';
        }
    }
}

export const internalAdapter = new InternalAdapter({
    enabled: true,
});
