import { Socket } from 'socket.io';
import {
    ChatMessagePayload,
    ChatMessageEvent,
    ChatHistoryRequest,
    ChatHistoryResponse,
    TypingEvent,
    ReadReceiptEvent,
    ROOM_PREFIX,
    SocketData,
} from '../types';
import { socketService } from '../../services/SocketService';
import { messageRepository, conversationRepository, caseRepository } from '../../repositories';
import { SenderType, MessageType, UserRole } from '../../models';
import logger from '../../common/logger';

type AuthenticatedSocket = Socket<
    Record<string, unknown>,
    Record<string, unknown>,
    Record<string, unknown>,
    SocketData
>;

const canAccessCase = async (socket: AuthenticatedSocket, caseId: string): Promise<boolean> => {
    const user = socket.data.user;
    const caseData = await caseRepository.findById(caseId);

    if (!caseData) return false;

    if (user.role === UserRole.ADMIN || user.role === UserRole.GRO) {
        return true;
    }

    if (user.role === UserRole.AGENT) {
        return caseData.assignedTo === user.id;
    }

    // Customers can access their own case room
    if ((user.role as string) === 'CUSTOMER') {
        return caseData.customerId === user.id;
    }

    return false;
};

export const registerChatHandlers = (socket: AuthenticatedSocket): void => {
    logger.info({ socketId: socket.id, userId: socket.data.user.id }, 'Registering chat handlers');

    socket.on('chat:join', async (data: { caseId: string }) => {
        logger.info(
            { socketId: socket.id, userId: socket.data.user.id, data },
            'Received chat:join event'
        );
        try {
            const { caseId } = data;

            if (!caseId) {
                logger.warn({ socketId: socket.id }, 'chat:join missing caseId');
                socketService.emitError(socket.id, {
                    code: 'AE-WS003',
                    message: 'Case ID is required',
                });
                return;
            }

            const hasAccess = await canAccessCase(socket, caseId);
            logger.info(
                { socketId: socket.id, caseId, hasAccess, userRole: socket.data.user.role },
                'Access check result'
            );

            if (!hasAccess) {
                logger.warn(
                    { socketId: socket.id, caseId, userId: socket.data.user.id },
                    'Access denied to case room'
                );
                socketService.emitError(socket.id, {
                    code: 'AE-WS002',
                    message: 'Not authorized to join this case room',
                });
                return;
            }

            const room = `${ROOM_PREFIX.CASE}${caseId}`;
            socketService.joinRoom(socket, room);

            logger.info(
                { userId: socket.data.user.id, caseId, room },
                'User joined case chat room'
            );
        } catch (error) {
            logger.error({ error, userId: socket.data.user.id }, 'Error joining chat room');
            socketService.emitError(socket.id, {
                code: 'AE-WS005',
                message: 'Failed to join chat room',
            });
        }
    });

    socket.on('chat:leave', (data: { caseId: string }) => {
        const { caseId } = data;

        if (!caseId) return;

        const room = `${ROOM_PREFIX.CASE}${caseId}`;
        socketService.leaveRoom(socket, room);

        logger.info({ userId: socket.data.user.id, caseId }, 'User left case chat room');
    });

    socket.on(
        'chat:message',
        async (
            data: ChatMessagePayload,
            callback?: (response: { success: boolean; messageId?: string; error?: string }) => void
        ) => {
            try {
                const { caseId, conversationId, content, type, isInternal } = data;
                const user = socket.data.user;

                if (!caseId || !content) {
                    if (callback) {
                        callback({ success: false, error: 'Case ID and content are required' });
                    }
                    return;
                }

                const hasAccess = await canAccessCase(socket, caseId);
                if (!hasAccess) {
                    if (callback) {
                        callback({
                            success: false,
                            error: 'Not authorized to send messages in this case',
                        });
                    }
                    return;
                }

                let actualConversationId = conversationId;
                if (!actualConversationId) {
                    const conversation = await conversationRepository.findByCaseId(caseId);
                    if (conversation) {
                        actualConversationId = conversation.id;
                    }
                }

                if (!actualConversationId) {
                    if (callback) {
                        callback({ success: false, error: 'Conversation not found for this case' });
                    }
                    return;
                }

                const message = await messageRepository.createMessage(
                    actualConversationId,
                    SenderType.AGENT,
                    content,
                    {
                        senderId: user.id,
                        messageType: type || MessageType.TEXT,
                        isInternalNote: isInternal || false,
                    }
                );

                await conversationRepository.updateLastMessageAt(actualConversationId);

                const chatMessageEvent: ChatMessageEvent = {
                    id: message.id,
                    caseId,
                    conversationId: actualConversationId,
                    content: message.content,
                    type: message.messageType,
                    sender: {
                        id: user.id,
                        name: user.name,
                        type: SenderType.AGENT,
                    },
                    isInternal: message.isInternalNote,
                    createdAt: message.createdAt,
                };

                socketService.sendChatMessage(caseId, chatMessageEvent);

                if (callback) {
                    callback({ success: true, messageId: message.id });
                }

                logger.info(
                    { userId: user.id, caseId, messageId: message.id },
                    'Chat message sent'
                );
            } catch (error) {
                logger.error({ error, userId: socket.data.user.id }, 'Error sending chat message');
                if (callback) {
                    callback({ success: false, error: 'Failed to send message' });
                }
            }
        }
    );

    socket.on(
        'chat:typing',
        async (data: { caseId: string; conversationId?: string; isTyping: boolean }) => {
            try {
                const { caseId, conversationId, isTyping } = data;
                const user = socket.data.user;

                if (!caseId) return;

                const hasAccess = await canAccessCase(socket, caseId);
                if (!hasAccess) return;

                let actualConversationId = conversationId || '';
                if (!actualConversationId) {
                    const conversation = await conversationRepository.findByCaseId(caseId);
                    if (conversation) {
                        actualConversationId = conversation.id;
                    }
                }

                const typingEvent: TypingEvent = {
                    caseId,
                    conversationId: actualConversationId,
                    userId: user.id,
                    userName: user.name,
                    isTyping,
                };

                socketService.sendTypingIndicator(caseId, typingEvent);
            } catch (error) {
                logger.error(
                    { error, userId: socket.data.user.id },
                    'Error broadcasting typing indicator'
                );
            }
        }
    );

    socket.on(
        'chat:read',
        async (data: { caseId: string; conversationId: string; messageId: string }) => {
            try {
                const { caseId, conversationId, messageId } = data;
                const user = socket.data.user;

                if (!caseId || !conversationId || !messageId) return;

                const hasAccess = await canAccessCase(socket, caseId);
                if (!hasAccess) return;

                await messageRepository.markRead(messageId);

                const readReceiptEvent: ReadReceiptEvent = {
                    caseId,
                    conversationId,
                    messageId,
                    userId: user.id,
                    readAt: new Date(),
                };

                socketService.emitToCase(caseId, 'chat:read', readReceiptEvent);

                logger.debug({ userId: user.id, caseId, messageId }, 'Message marked as read');
            } catch (error) {
                logger.error(
                    { error, userId: socket.data.user.id },
                    'Error marking message as read'
                );
            }
        }
    );

    socket.on(
        'chat:history',
        async (
            data: ChatHistoryRequest,
            callback?: (response: ChatHistoryResponse | { error: string }) => void
        ) => {
            try {
                const { caseId, beforeId, limit = 50 } = data;
                const user = socket.data.user;

                if (!caseId) {
                    if (callback) {
                        callback({ error: 'Case ID is required' });
                    }
                    return;
                }

                const hasAccess = await canAccessCase(socket, caseId);
                if (!hasAccess) {
                    if (callback) {
                        callback({ error: 'Not authorized to access this case' });
                    }
                    return;
                }

                const conversation = await conversationRepository.findByCaseId(caseId);
                if (!conversation) {
                    if (callback) {
                        callback({
                            caseId,
                            messages: [],
                            hasMore: false,
                            oldestId: null,
                        });
                    }
                    return;
                }

                const includeInternalNotes =
                    user.role === UserRole.ADMIN ||
                    user.role === UserRole.GRO ||
                    user.role === UserRole.AGENT;

                const actualLimit = Math.min(Math.max(limit, 1), 100);

                const messages = await messageRepository.findByConversation(conversation.id, {
                    includeInternalNotes,
                    limit: actualLimit + 1,
                    before: beforeId,
                });

                const hasMore = messages.length > actualLimit;
                const resultMessages = hasMore ? messages.slice(0, actualLimit) : messages;

                const chatMessages: ChatMessageEvent[] = resultMessages.map((msg) => {
                    const msgWithSender = msg as unknown as {
                        sender?: { firstName: string; lastName: string };
                    };
                    const senderName = msgWithSender.sender
                        ? `${msgWithSender.sender.firstName} ${msgWithSender.sender.lastName}`
                        : msg.senderType === SenderType.AI
                          ? 'AI Assistant'
                          : 'Customer';

                    return {
                        id: msg.id,
                        caseId,
                        conversationId: conversation.id,
                        content: msg.content,
                        type: msg.messageType,
                        sender: {
                            id: msg.senderId,
                            name: senderName,
                            type: msg.senderType,
                        },
                        isInternal: msg.isInternalNote,
                        createdAt: msg.createdAt,
                    };
                });

                const response: ChatHistoryResponse = {
                    caseId,
                    messages: chatMessages,
                    hasMore,
                    oldestId:
                        chatMessages.length > 0 ? chatMessages[chatMessages.length - 1].id : null,
                };

                if (callback) {
                    callback(response);
                }

                logger.debug(
                    { userId: user.id, caseId, messageCount: chatMessages.length },
                    'Chat history retrieved'
                );
            } catch (error) {
                logger.error(
                    { error, userId: socket.data.user.id },
                    'Error retrieving chat history'
                );
                if (callback) {
                    callback({ error: 'Failed to retrieve chat history' });
                }
            }
        }
    );
};
