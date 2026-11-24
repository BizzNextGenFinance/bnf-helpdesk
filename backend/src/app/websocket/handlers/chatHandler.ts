import { Socket } from 'socket.io';
import {
    ChatMessagePayload,
    ChatMessageEvent,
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

    if (user.role === UserRole.SUPERVISOR) {
        return true;
    }

    if (user.role === UserRole.AGENT) {
        return caseData.assignedTo === user.id;
    }

    return false;
};

export const registerChatHandlers = (socket: AuthenticatedSocket): void => {
    socket.on('chat:join', async (data: { caseId: string }) => {
        try {
            const { caseId } = data;

            if (!caseId) {
                socketService.emitError(socket.id, {
                    code: 'AE-WS003',
                    message: 'Case ID is required',
                });
                return;
            }

            const hasAccess = await canAccessCase(socket, caseId);
            if (!hasAccess) {
                socketService.emitError(socket.id, {
                    code: 'AE-WS002',
                    message: 'Not authorized to join this case room',
                });
                return;
            }

            const room = `${ROOM_PREFIX.CASE}${caseId}`;
            socketService.joinRoom(socket, room);

            logger.info({ userId: socket.data.user.id, caseId }, 'User joined case chat room');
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
};
