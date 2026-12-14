import { Socket, Namespace } from 'socket.io';
import { v4 as uuidv4 } from 'uuid';
import {
    webChatAdapter,
    conversationChannelService,
    WebChatSocketData,
    WebChatMessageEvent,
    WebChatHistoryResponse,
} from '../../channels';
import {
    conversationRepository,
    messageRepository,
    attachmentRepository,
    caseRepository,
    userRepository,
} from '../../repositories';
import {
    ChannelType,
    MessageType,
    SenderType,
    UploaderType,
    AttachmentSourceChannel,
} from '../../models/enums';
import { Message } from '../../models';
import { attachmentIngestionService, socketService } from '../../services';
import { emitNotificationEvent } from '../../events/notificationEvents';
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

    logger.info({ socketId: socket.id, sessionId: data?.sessionId }, 'WebChat socket connected');

    /**
     * Initialize chat session
     */
    socket.on(
        'widget:init',
        async (
            payload: { customerMobile: string; customerName?: string; sessionId?: string },
            callback?: (response: {
                sessionId: string;
                conversationId?: string;
                error?: string;
            }) => void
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
                const roomName = `${WEBCHAT_ROOM_PREFIX}${conversation.id}`;
                socket.join(roomName);

                // Register with adapter
                webChatAdapter.registerSocket(
                    socket,
                    sessionId,
                    payload.customerMobile,
                    payload.customerName,
                    conversation.id
                );

                logger.info(
                    {
                        socketId: socket.id,
                        sessionId,
                        conversationId: conversation.id,
                        room: roomName,
                    },
                    'WebChat session initialized - customer joined room'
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
     * Handle attachment upload from customer (with message)
     */
    socket.on(
        'widget:attachment',
        async (
            payload: { file: string; fileName: string; mimeType: string; message?: string },
            callback?: (response: {
                success: boolean;
                attachmentId?: string;
                messageId?: string;
                downloadUrl?: string;
                error?: string;
                errorCode?: string;
            }) => void
        ) => {
            logger.info(
                { socketId: socket.id, fileName: payload.fileName, hasMessage: !!payload.message },
                'Received widget:attachment event'
            );

            try {
                const socketData = socket.data as WebChatConnectionData;

                if (!socketData?.sessionId || !socketData?.conversationId) {
                    logger.warn(
                        { socketId: socket.id },
                        'Session not initialized for attachment upload'
                    );
                    if (callback) {
                        callback({ success: false, error: 'Session not initialized' });
                    }
                    return;
                }

                logger.info(
                    { socketId: socket.id, sessionId: socketData.sessionId },
                    'Step 1: Parsing file data'
                );
                const base64Data = payload.file.replace(/^data:[^;]+;base64,/, '');
                const fileBuffer = Buffer.from(base64Data, 'base64');
                logger.info(
                    { socketId: socket.id, fileSize: fileBuffer.length },
                    'Step 2: File parsed'
                );

                // Get conversation to check for caseId
                logger.info(
                    { socketId: socket.id, conversationId: socketData.conversationId },
                    'Step 3: Looking up conversation'
                );
                const conversation = await conversationRepository.findById(
                    socketData.conversationId
                );
                logger.info(
                    { socketId: socket.id, hasCaseId: !!conversation?.caseId },
                    'Step 4: Conversation lookup complete'
                );

                const result = await attachmentIngestionService.ingest({
                    file: fileBuffer,
                    fileName: payload.fileName,
                    mimeType: payload.mimeType,
                    sizeBytes: fileBuffer.length,
                    channel: AttachmentSourceChannel.WEB_CHAT,
                    conversationId: socketData.conversationId,
                    caseId: conversation?.caseId || undefined,
                    uploadedByType: UploaderType.CUSTOMER,
                });

                if (!result.success) {
                    logger.warn(
                        { socketId: socket.id, error: result.error, code: result.errorCode },
                        'Customer attachment upload failed validation'
                    );
                    if (callback) {
                        callback({
                            success: false,
                            error: result.error,
                            errorCode: result.errorCode,
                        });
                    }
                    return;
                }

                // Use the actual message content from the user, not just "Attachment: filename"
                const messageContent = payload.message?.trim() || `Attachment: ${payload.fileName}`;

                const message = await Message.create({
                    conversationId: socketData.conversationId,
                    senderType: SenderType.CUSTOMER,
                    messageType: MessageType.DOCUMENT,
                    content: messageContent,
                    isInternalNote: false,
                });

                if (result.attachmentId) {
                    await attachmentIngestionService.linkToMessage(result.attachmentId, message.id);
                }

                logger.info(
                    {
                        socketId: socket.id,
                        sessionId: socketData.sessionId,
                        attachmentId: result.attachmentId,
                        messageId: message.id,
                        caseId: conversation?.caseId,
                    },
                    'Customer attachment uploaded'
                );

                // Build attachment preview for WebChat (uses array format)
                const attachmentPreview = result.attachmentId
                    ? {
                          id: result.attachmentId,
                          fileName: payload.fileName,
                          sizeBytes: fileBuffer.length,
                          downloadUrl: result.downloadUrl || '',
                      }
                    : null;

                // Build attachment info for agent dashboard (uses object format with more fields)
                const attachmentInfo = result.attachmentId
                    ? {
                          id: result.attachmentId,
                          fileName: payload.fileName,
                          originalName: payload.fileName,
                          mimeType: payload.mimeType,
                          sizeBytes: fileBuffer.length,
                          downloadUrl: result.downloadUrl || '',
                      }
                    : null;

                if (callback) {
                    callback({
                        success: true,
                        attachmentId: result.attachmentId,
                        messageId: message.id,
                        downloadUrl: result.downloadUrl,
                    });
                }

                // Emit to customer (the sender) with the message confirmation
                // WebChat uses 'attachments' (array) format per WebChatMessageEvent interface
                socket.emit('widget:message', {
                    id: message.id,
                    content: messageContent,
                    messageType: MessageType.DOCUMENT,
                    senderType: SenderType.CUSTOMER,
                    senderName: 'You',
                    timestamp: message.createdAt,
                    isRead: false,
                    attachments: attachmentPreview ? [attachmentPreview] : [],
                });

                // If there's a case associated, notify agents via the proper channel
                // Agent dashboard uses 'attachment' (singular object) format
                if (conversation?.caseId) {
                    socketService.notifyNewMessage(conversation.caseId, {
                        id: message.id,
                        caseId: conversation.caseId,
                        conversationId: socketData.conversationId,
                        senderType: SenderType.CUSTOMER,
                        senderId: conversation.customerId || '',
                        senderName: socketData.customerName || 'Customer',
                        content: messageContent,
                        isInternal: false,
                        attachment: attachmentInfo,
                        createdAt: message.createdAt,
                    });

                    logger.info(
                        { caseId: conversation.caseId, messageId: message.id },
                        'Customer attachment message emitted to agent via socket'
                    );

                    // Send email notification to agent (same as normal messages)
                    try {
                        const caseData = await caseRepository.findById(conversation.caseId);
                        if (
                            caseData?.emailThreadId &&
                            caseData.assignedTo &&
                            caseData.humanHandover
                        ) {
                            const agent = await userRepository.findById(caseData.assignedTo);
                            if (agent?.email) {
                                // Build email attachments array with actual file content
                                const emailAttachments = attachmentInfo
                                    ? [
                                          {
                                              filename: payload.fileName,
                                              content: fileBuffer,
                                              contentType: payload.mimeType,
                                          },
                                      ]
                                    : undefined;

                                emitNotificationEvent('case:customer_message', {
                                    caseId: caseData.id,
                                    caseNumber: caseData.caseNumber,
                                    customerId: conversation.customerId || undefined,
                                    customerName: socketData.customerName || 'Customer',
                                    customerMessage: messageContent,
                                    agentId: caseData.assignedTo,
                                    agentEmail: agent.email,
                                    emailThreadId: caseData.emailThreadId,
                                    categoryName: undefined,
                                    attachments: emailAttachments,
                                });

                                logger.info(
                                    {
                                        caseId: caseData.id,
                                        agentEmail: agent.email,
                                        hasAttachment: !!emailAttachments,
                                    },
                                    'Customer attachment message notification sent to agent via email'
                                );
                            }
                        }
                    } catch (emailError) {
                        logger.error(
                            { error: emailError, caseId: conversation.caseId },
                            'Failed to send customer attachment email notification'
                        );
                    }
                }
            } catch (error) {
                logger.error({ error, socketId: socket.id }, 'WebChat attachment upload failed');
                if (callback) {
                    callback({ success: false, error: 'Failed to upload attachment' });
                }
            }
        }
    );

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
                const formattedMessages: WebChatMessageEvent[] = resultMessages
                    .reverse()
                    .map((msg) => {
                        // Format attachments for WebChat (uses fileName, not originalName)
                        const msgWithAttachments = msg as Message & {
                            attachments?: Array<{
                                id: string;
                                fileName: string;
                                originalName: string;
                                mimeType: string;
                                sizeBytes: number;
                            }>;
                        };
                        const attachments =
                            msgWithAttachments.attachments?.map((att) => ({
                                id: att.id,
                                fileName: att.originalName || att.fileName,
                                sizeBytes: att.sizeBytes,
                                downloadUrl: `/api/v1/attachments/${att.id}/download`,
                            })) || [];

                        return {
                            id: msg.id,
                            content: msg.content,
                            messageType: msg.messageType,
                            senderType: msg.senderType,
                            senderName: getSenderDisplayName(msg.senderType),
                            timestamp: msg.createdAt,
                            isRead: msg.isRead || false,
                            attachments,
                        };
                    });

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
