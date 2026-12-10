import { Server as SocketServer, Socket } from 'socket.io';
import { v4 as uuidv4 } from 'uuid';
import { ChannelType, MessageType, SenderType } from '../../models/enums';
import {
    IChannelAdapter,
    UnifiedInboundMessage,
    OutboundMessage,
    DeliveryResult,
    ChannelAdapterConfig,
} from '../interfaces';
import { BaseAdapter } from './BaseAdapter';
import logger from '../../common/logger';

/**
 * WebChat-specific inbound payload from the chat widget
 */
export interface WebChatInboundPayload {
    sessionId: string;
    customerMobile: string;
    customerName?: string;
    content: string;
    messageType?: MessageType;
    timestamp?: string;
    attachments?: Array<{
        type: 'image' | 'document';
        url: string;
        fileName?: string;
        mimeType?: string;
        sizeBytes?: number;
    }>;
}

/**
 * WebChat widget session data
 */
export interface WebChatSession {
    sessionId: string;
    socketId: string | null;
    customerMobile: string;
    customerName?: string;
    conversationId?: string;
    isAuthenticated: boolean;
    connectedAt: Date;
    lastActivityAt: Date;
}

/**
 * Events emitted to WebChat widget clients
 */
export interface WebChatClientEvents {
    'widget:message': (data: WebChatMessageEvent) => void;
    'widget:typing': (data: { isTyping: boolean; senderName?: string }) => void;
    'widget:read': (data: { messageId: string; readAt: Date }) => void;
    'widget:connected': (data: { sessionId: string; conversationId?: string }) => void;
    'widget:error': (data: { code: string; message: string }) => void;
    'widget:handover': (data: { agentName: string; message?: string }) => void;
    'widget:queue-position': (data: { position: number; estimatedWaitMinutes: number }) => void;
}

/**
 * Events received from WebChat widget clients
 */
export interface WebChatServerEvents {
    'widget:init': (
        data: { customerMobile: string; customerName?: string },
        callback?: (response: { sessionId: string; conversationId?: string }) => void
    ) => void;
    'widget:message': (
        data: { content: string; messageType?: MessageType },
        callback?: (response: { success: boolean; messageId?: string; error?: string }) => void
    ) => void;
    'widget:typing': (data: { isTyping: boolean }) => void;
    'widget:read': (data: { messageId: string }) => void;
    'widget:history': (
        data: { beforeId?: string; limit?: number },
        callback?: (response: WebChatHistoryResponse | { error: string }) => void
    ) => void;
}

export interface WebChatMessageEvent {
    id: string;
    content: string;
    messageType: MessageType;
    senderType: SenderType;
    senderName?: string;
    timestamp: Date;
    isRead?: boolean;
    attachments?: AttachmentPreview[];
}

export interface AttachmentPreview {
    id: string;
    fileName: string;
    sizeBytes: number;
    downloadUrl: string;
}

export interface WebChatHistoryResponse {
    messages: WebChatMessageEvent[];
    hasMore: boolean;
}

export interface WebChatSocketData {
    sessionId: string;
    customerMobile: string;
    customerName?: string;
    conversationId?: string;
    isAuthenticated: boolean;
    connectedAt: Date;
}

const WEBCHAT_ROOM_PREFIX = 'webchat:';

/**
 * WebChatAdapter - Handles customer-facing web chat widget communication
 *
 * Features:
 * - WebSocket connection for real-time messaging
 * - REST API fallback for environments without WebSocket
 * - Session management
 * - Message delivery tracking
 */
export class WebChatAdapter extends BaseAdapter {
    readonly channel = ChannelType.WEB_CHAT;
    private io: SocketServer | null = null;
    private sessions: Map<string, WebChatSession> = new Map();
    private messageCallbacks: Map<string, (result: DeliveryResult) => void> = new Map();

    constructor(config: ChannelAdapterConfig) {
        super(config);
    }

    /**
     * Initialize WebSocket server for WebChat
     */
    initializeWebSocket(io: SocketServer): void {
        this.io = io;
        this.setReady(true);
        logger.info('WebChatAdapter WebSocket initialized');
    }

    /**
     * Parse inbound message from WebChat widget
     */
    parseInbound(rawPayload: unknown): UnifiedInboundMessage {
        const payload = rawPayload as WebChatInboundPayload;

        const message: UnifiedInboundMessage = {
            channel: ChannelType.WEB_CHAT,
            sessionId: payload.sessionId,
            customerIdentifier: payload.customerMobile,
            customerName: payload.customerName,
            content: payload.content,
            messageType: payload.messageType || MessageType.TEXT,
            timestamp: payload.timestamp ? new Date(payload.timestamp) : new Date(),
            metadata: {
                attachments: payload.attachments?.map((att) => ({
                    type: att.type,
                    url: att.url,
                    fileName: att.fileName,
                    mimeType: att.mimeType,
                    sizeBytes: att.sizeBytes,
                })),
                rawPayload: payload,
            },
        };

        this.logInbound(message);
        return message;
    }

    /**
     * Send message to WebChat widget
     */
    async send(message: OutboundMessage): Promise<DeliveryResult> {
        if (!this.io) {
            return this.createErrorResult(
                'WEBCHAT_NOT_INITIALIZED',
                'WebChat WebSocket not initialized',
                true
            );
        }

        try {
            const session = this.findSessionByConversation(message.conversationId);
            const room = `${WEBCHAT_ROOM_PREFIX}${message.conversationId}`;

            logger.info(
                {
                    conversationId: message.conversationId,
                    hasMetadata: !!message.metadata,
                    hasAttachmentsInMetadata: !!message.metadata?.attachments,
                    attachmentsCount: message.metadata?.attachments?.length || 0,
                    rawAttachments: message.metadata?.attachments,
                },
                'WebChat send - processing outbound message'
            );

            // Map outbound attachments to WebChat attachment preview format
            const attachments: AttachmentPreview[] | undefined = message.metadata?.attachments
                ?.filter((att) => att.url && att.url.length > 0) // Skip attachments without URL
                ?.map((att) => {
                    // Try to extract attachment ID from URL (format: /api/v1/attachments/{id}/download)
                    const idMatch = att.url.match(/\/attachments\/([^/]+)\/download/);
                    const id = idMatch ? idMatch[1] : uuidv4();

                    logger.debug(
                        { originalUrl: att.url, extractedId: id, fileName: att.fileName },
                        'Mapping attachment for WebChat'
                    );

                    return {
                        id,
                        fileName: att.fileName || 'attachment',
                        sizeBytes: 0, // Size not available in OutboundAttachment
                        downloadUrl: att.url,
                    };
                });

            const messageEvent: WebChatMessageEvent = {
                id: message.messageId || uuidv4(),
                content: message.content,
                messageType: message.messageType,
                senderType: message.senderType,
                senderName: message.senderName,
                timestamp: new Date(),
                attachments: attachments?.length ? attachments : undefined,
            };

            logger.info(
                {
                    conversationId: message.conversationId,
                    room,
                    messageId: messageEvent.id,
                    hasAttachments: !!attachments?.length,
                    attachmentCount: attachments?.length || 0,
                },
                'WebChat send - emitting widget:message via channel router'
            );

            this.io.to(room).emit('widget:message', messageEvent);

            const result = this.createSuccessResult(messageEvent.id);
            this.logOutbound(message, result);

            return result;
        } catch (error) {
            logger.error({ error, conversationId: message.conversationId }, 'WebChat send failed');
            return this.createErrorResult(
                'WEBCHAT_SEND_FAILED',
                error instanceof Error ? error.message : 'Unknown error',
                true
            );
        }
    }

    /**
     * Send typing indicator to WebChat widget
     */
    sendTypingIndicator(conversationId: string, isTyping: boolean, senderName?: string): void {
        if (!this.io) return;

        const room = `${WEBCHAT_ROOM_PREFIX}${conversationId}`;
        this.io.to(room).emit('widget:typing', { isTyping, senderName });
    }

    /**
     * Notify customer about human handover
     */
    notifyHandover(conversationId: string, agentName: string, message?: string): void {
        if (!this.io) return;

        const room = `${WEBCHAT_ROOM_PREFIX}${conversationId}`;
        this.io.to(room).emit('widget:handover', { agentName, message });
    }

    /**
     * Notify customer about queue position
     */
    notifyQueuePosition(
        conversationId: string,
        position: number,
        estimatedWaitMinutes: number
    ): void {
        if (!this.io) return;

        const room = `${WEBCHAT_ROOM_PREFIX}${conversationId}`;
        this.io.to(room).emit('widget:queue-position', { position, estimatedWaitMinutes });
    }

    /**
     * Register a WebChat socket connection
     */
    registerSocket(
        socket: Socket,
        sessionId: string,
        customerMobile: string,
        customerName?: string,
        conversationId?: string
    ): void {
        const session: WebChatSession = {
            sessionId,
            socketId: socket.id,
            customerMobile,
            customerName,
            conversationId,
            isAuthenticated: false,
            connectedAt: new Date(),
            lastActivityAt: new Date(),
        };

        this.sessions.set(sessionId, session);

        if (conversationId) {
            socket.join(`${WEBCHAT_ROOM_PREFIX}${conversationId}`);
        }

        logger.info(
            { sessionId, socketId: socket.id, customerMobile },
            'WebChat socket registered'
        );
    }

    /**
     * Unregister a WebChat socket connection
     */
    unregisterSocket(sessionId: string): void {
        const session = this.sessions.get(sessionId);
        if (session) {
            this.sessions.delete(sessionId);
            logger.info({ sessionId }, 'WebChat socket unregistered');
        }
    }

    /**
     * Update session with conversation ID
     */
    updateSessionConversation(sessionId: string, conversationId: string): void {
        const session = this.sessions.get(sessionId);
        if (session) {
            session.conversationId = conversationId;
            session.lastActivityAt = new Date();

            if (session.socketId && this.io) {
                const socket = this.io.sockets.sockets.get(session.socketId);
                if (socket) {
                    socket.join(`${WEBCHAT_ROOM_PREFIX}${conversationId}`);
                }
            }
        }
    }

    /**
     * Mark session as authenticated
     */
    markSessionAuthenticated(sessionId: string, customerId: string): void {
        const session = this.sessions.get(sessionId);
        if (session) {
            session.isAuthenticated = true;
            session.lastActivityAt = new Date();
        }
    }

    /**
     * Get session by session ID
     */
    getSession(sessionId: string): WebChatSession | undefined {
        return this.sessions.get(sessionId);
    }

    /**
     * Find session by conversation ID
     */
    findSessionByConversation(conversationId: string): WebChatSession | undefined {
        for (const session of this.sessions.values()) {
            if (session.conversationId === conversationId) {
                return session;
            }
        }
        return undefined;
    }

    /**
     * Get all active sessions
     */
    getActiveSessions(): WebChatSession[] {
        return Array.from(this.sessions.values());
    }

    /**
     * Send a message to a conversation (with optional attachments)
     */
    sendMessage(conversationId: string, message: WebChatMessageEvent): void {
        if (!this.io) {
            logger.warn('WebChat not initialized, cannot send message');
            return;
        }

        const room = `${WEBCHAT_ROOM_PREFIX}${conversationId}`;

        logger.info(
            {
                conversationId,
                room,
                messageId: message.id,
                hasAttachments: !!message.attachments?.length,
                attachments: message.attachments,
            },
            'WebChat sendMessage - emitting widget:message'
        );

        this.io.to(room).emit('widget:message', message);
    }

    /**
     * Clean up stale sessions
     */
    cleanupStaleSessions(maxInactiveMs: number = 30 * 60 * 1000): number {
        const now = Date.now();
        let cleanedCount = 0;

        for (const [sessionId, session] of this.sessions.entries()) {
            if (now - session.lastActivityAt.getTime() > maxInactiveMs) {
                this.sessions.delete(sessionId);
                cleanedCount++;
            }
        }

        if (cleanedCount > 0) {
            logger.info({ cleanedCount }, 'Cleaned up stale WebChat sessions');
        }

        return cleanedCount;
    }

    /**
     * Get room name for a conversation
     */
    static getRoomName(conversationId: string): string {
        return `${WEBCHAT_ROOM_PREFIX}${conversationId}`;
    }
}

export const webChatAdapter = new WebChatAdapter({
    enabled: true,
});
