import { Socket, Namespace } from 'socket.io';
import { v4 as uuidv4 } from 'uuid';
import {
    webChatAdapter,
    conversationChannelService,
    WebChatSocketData,
    WebChatMessageEvent,
    WebChatHistoryResponse,
} from '../../channels';
import { conversationRepository, messageRepository } from '../../repositories';
import { ChannelType, MessageType, SenderType } from '../../models/enums';
import logger from '../../common/logger';

const WEBCHAT_ROOM_PREFIX = 'webchat:';

/**
 * WebChat socket data stored on each connection
 */
interface WebChatConnectionData {
    sessionId: string;
    customerMobile: string;
    customerName?: string;
    conversationId?: string;
    isAuthenticated: boolean;
    connectedAt: Date;
}

/**
 * Register WebChat socket handlers for customer-facing chat widget
 *
 * This creates a separate namespace /webchat for customer connections,
 * keeping them isolated from the internal /socket.io namespace used by agents.
 */
export const registerWebChatHandlers = (socket: Socket): void => {
    const data = socket.data as WebChatConnectionData;

    logger.info(
        { socketId: socket.id, sessionId: data?.sessionId },
        'WebChat socket connected'
    );

    /**
     * Initialize chat session
     */
    socket.on(
        'widget:init',
        async (
            payload: { customerMobile: string; customerName?: string; sessionId?: string },
            callback?: (response: { sessionId: string; conversationId?: string; error?: string }) => void
        ) => {
            try {
                const sessionId = payload.sessionId || `webchat_${uuidv4()}`;

                // Find or create conversation
                const conversation = await conversationRepository.findOrCreateBySession(
                    sessionId,
                    ChannelType.WEB_CHAT,
                    payload.customerMobile
                );

                // Update customer name if provided
                if (payload.customerName && !conversation.customerName) {
                    await conversationRepository.update(conversation.id, {
                        customerName: payload.customerName,
                    } as never);
                }

                // Store session data on socket
                socket.data = {
                    sessionId,
                    customerMobile: payload.customerMobile,
                    customerName: payload.customerName || conversation.customerName,
                    conversationId: conversation.id,
                    isAuthenticated: conversation.isAuthenticated,
                    connectedAt: new Date(),
                } as WebChatConnectionData;

                // Join conversation room
                socket.join(`${WEBCHAT_ROOM_PREFIX}${conversation.id}`);

                // Register with adapter
                webChatAdapter.registerSocket(
                    socket,
                    sessionId,
                    payload.customerMobile,
                    payload.customerName,
                    conversation.id
                );

                logger.info(
                    { socketId: socket.id, sessionId, conversationId: conversation.id },
                    'WebChat session initialized'
                );

                if (callback) {
                    callback({
                        sessionId,
                        conversationId: conversation.id,
                    });
                }

                // Emit connected event
                socket.emit('widget:connected', {
                    sessionId,
                    conversationId: conversation.id,
                });
            } catch (error) {
                logger.error({ error, socketId: socket.id }, 'WebChat init failed');
                if (callback) {
                    callback({
                        sessionId: '',
                        error: 'Failed to initialize chat session',
                    });
                }
            }
        }
    );

    /**
     * Handle incoming message from customer
     */
    socket.on(
        'widget:message',
        async (
            payload: { content: string; messageType?: MessageType },
            callback?: (response: { success: boolean; messageId?: string; error?: string }) => void
        ) => {
            try {
                const socketData = socket.data as WebChatConnectionData;

                if (!socketData?.sessionId || !socketData?.conversationId) {
                    if (callback) {
                        callback({ success: false, error: 'Session not initialized' });
                    }
                    return;
                }

                // Process through channel service
                const result = await conversationChannelService.processInbound({
                    channel: ChannelType.WEB_CHAT,
                    sessionId: socketData.sessionId,
                    customerIdentifier: socketData.customerMobile,
                    customerName: socketData.customerName,
                    content: payload.content,
                    messageType: payload.messageType || MessageType.TEXT,
                    timestamp: new Date(),
                    metadata: {},
                });

                logger.info(
                    {
                        socketId: socket.id,
                        sessionId: socketData.sessionId,
                        messageId: result.messageId,
                    },
                    'WebChat message received'
                );

                if (callback) {
                    callback({ success: true, messageId: result.messageId });
                }

                // If AI responded, the response is already sent via channel router
                // No need to emit again here
            } catch (error) {
                logger.error({ error, socketId: socket.id }, 'WebChat message failed');
                if (callback) {
                    callback({ success: false, error: 'Failed to send message' });
                }
            }
        }
    );

    /**
     * Handle typing indicator from customer
     */
    socket.on('widget:typing', (payload: { isTyping: boolean }) => {
        const socketData = socket.data as WebChatConnectionData;

        if (!socketData?.conversationId) return;

        // Broadcast to agents watching this conversation
        const room = `${WEBCHAT_ROOM_PREFIX}${socketData.conversationId}`;
        socket.to(room).emit('widget:typing', {
            isTyping: payload.isTyping,
            senderName: socketData.customerName || 'Customer',
        });
    });

    /**
     * Handle read receipt from customer
     */
    socket.on('widget:read', async (payload: { messageId: string }) => {
        const socketData = socket.data as WebChatConnectionData;

        if (!socketData?.conversationId || !payload.messageId) return;

        try {
            await messageRepository.markRead(payload.messageId);

            const room = `${WEBCHAT_ROOM_PREFIX}${socketData.conversationId}`;
            socket.to(room).emit('widget:read', {
                messageId: payload.messageId,
                readAt: new Date(),
            });
        } catch (error) {
            logger.error({ error, messageId: payload.messageId }, 'Failed to mark message read');
        }
    });

    /**
     * Get message history
     */
    socket.on(
        'widget:history',
        async (
            payload: { beforeId?: string; limit?: number },
            callback?: (response: WebChatHistoryResponse | { error: string }) => void
        ) => {
            try {
                const socketData = socket.data as WebChatConnectionData;

                if (!socketData?.conversationId) {
                    if (callback) {
                        callback({ error: 'Session not initialized' });
                    }
                    return;
                }

                const limit = Math.min(Math.max(payload.limit || 50, 1), 100);

                const messages = await messageRepository.findByConversation(
                    socketData.conversationId,
                    {
                        limit: limit + 1,
                        before: payload.beforeId,
                        includeInternalNotes: false,
                    }
                );

                const hasMore = messages.length > limit;
                const resultMessages = hasMore ? messages.slice(0, limit) : messages;

                // Reverse to get chronological order (oldest first) for display
                const formattedMessages: WebChatMessageEvent[] = resultMessages.reverse().map((msg) => ({
                    id: msg.id,
                    content: msg.content,
                    messageType: msg.messageType,
                    senderType: msg.senderType,
                    senderName: getSenderDisplayName(msg.senderType),
                    timestamp: msg.createdAt,
                    isRead: msg.isRead || false,
                }));

                if (callback) {
                    callback({
                        messages: formattedMessages,
                        hasMore,
                    });
                }
            } catch (error) {
                logger.error({ error, socketId: socket.id }, 'Failed to get history');
                if (callback) {
                    callback({ error: 'Failed to retrieve message history' });
                }
            }
        }
    );

    /**
     * Handle disconnect
     */
    socket.on('disconnect', (reason) => {
        const socketData = socket.data as WebChatConnectionData;

        if (socketData?.sessionId) {
            webChatAdapter.unregisterSocket(socketData.sessionId);
        }

        logger.info(
            { socketId: socket.id, sessionId: socketData?.sessionId, reason },
            'WebChat socket disconnected'
        );
    });
};

/**
 * Initialize WebChat namespace on Socket.io server
 */
export const initializeWebChatNamespace = (io: import('socket.io').Server): Namespace => {
    const webChatNamespace = io.of('/webchat');

    webChatNamespace.on('connection', (socket) => {
        registerWebChatHandlers(socket);
    });

    // Initialize adapter with the namespace
    webChatAdapter.initializeWebSocket(webChatNamespace as unknown as import('socket.io').Server);

    logger.info('WebChat namespace initialized at /webchat');

    return webChatNamespace;
};

function getSenderDisplayName(senderType: SenderType): string {
    switch (senderType) {
        case SenderType.AI:
            return 'AI Assistant';
        case SenderType.AGENT:
            return 'Support Agent';
        case SenderType.SYSTEM:
            return 'System';
        case SenderType.CUSTOMER:
            return 'You';
        default:
            return 'Unknown';
    }
}
