import { Socket } from 'socket.io';
import { ROOM_PREFIX, SocketData, CaseDetailEvent } from '../types';
import { socketService } from '../../services/SocketService';
import {
    caseRepository,
    categoryRepository,
    queueRepository,
    userRepository,
    conversationRepository,
} from '../../repositories';
import { UserRole, Message, SenderType, MessageType } from '../../models';
import { UploaderType, AttachmentSourceChannel } from '../../models/enums';
import { attachmentIngestionService } from '../../services';
import { webChatAdapter } from '../../channels';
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

    return false;
};

export const registerCaseHandlers = (socket: AuthenticatedSocket): void => {
    socket.on('case:subscribe', async (data: { caseId: string }) => {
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
                    message: 'Not authorized to subscribe to this case',
                });
                return;
            }

            const room = `${ROOM_PREFIX.CASE}${caseId}`;
            socketService.joinRoom(socket, room);

            logger.info({ userId: socket.data.user.id, caseId }, 'User subscribed to case');
        } catch (error) {
            logger.error({ error, userId: socket.data.user.id }, 'Error subscribing to case');
            socketService.emitError(socket.id, {
                code: 'AE-WS005',
                message: 'Failed to subscribe to case',
            });
        }
    });

    socket.on('case:unsubscribe', (data: { caseId: string }) => {
        const { caseId } = data;

        if (!caseId) return;

        const room = `${ROOM_PREFIX.CASE}${caseId}`;
        socketService.leaveRoom(socket, room);

        logger.info({ userId: socket.data.user.id, caseId }, 'User unsubscribed from case');
    });

    socket.on(
        'case:get-details',
        async (
            data: { caseId: string },
            callback?: (response: CaseDetailEvent | { error: string }) => void
        ) => {
            try {
                const { caseId } = data;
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

                const caseData = await caseRepository.findById(caseId);
                if (!caseData) {
                    if (callback) {
                        callback({ error: 'Case not found' });
                    }
                    return;
                }

                let category: { id: string; code: string; name: string } | null = null;
                if (caseData.categoryId) {
                    const categoryData = await categoryRepository.findById(caseData.categoryId);
                    if (categoryData) {
                        category = {
                            id: categoryData.id,
                            code: categoryData.code,
                            name: categoryData.name,
                        };
                    }
                }

                let assignedQueue: { id: string; code: string; name: string } | null = null;
                if (caseData.assignedQueueId) {
                    const queueData = await queueRepository.findById(caseData.assignedQueueId);
                    if (queueData) {
                        assignedQueue = {
                            id: queueData.id,
                            code: queueData.code,
                            name: queueData.name,
                        };
                    }
                }

                let assignedAgent: { id: string; name: string; email: string } | null = null;
                if (caseData.assignedTo) {
                    const agentData = await userRepository.findById(caseData.assignedTo);
                    if (agentData) {
                        assignedAgent = {
                            id: agentData.id,
                            name: `${agentData.firstName} ${agentData.lastName}`,
                            email: agentData.email,
                        };
                    }
                }

                const caseDetail: CaseDetailEvent = {
                    caseId: caseData.id,
                    caseNumber: caseData.caseNumber,
                    customerId: caseData.customerId,
                    customerName: caseData.customerName,
                    customerMobile: caseData.customerMobile,
                    customerEmail: caseData.customerEmail,
                    loanAccountNumber: caseData.loanAccountNumber,
                    status: caseData.status,
                    priority: caseData.priority,
                    channel: caseData.channel,
                    isEscalated: caseData.isEscalated,
                    isSensitive: caseData.isSensitive,
                    escalationCount: caseData.escalationCount,
                    reopenCount: caseData.reopenCount,
                    category,
                    assignedQueue,
                    assignedAgent,
                    resolutionSummary: caseData.resolutionSummary,
                    resolutionAction: caseData.resolutionAction,
                    resolvedAt: caseData.resolvedAt,
                    closedAt: caseData.closedAt,
                    createdAt: caseData.createdAt,
                    updatedAt: caseData.updatedAt,
                };

                if (callback) {
                    callback(caseDetail);
                }

                logger.debug({ userId: user.id, caseId }, 'Case details retrieved');
            } catch (error) {
                logger.error(
                    { error, userId: socket.data.user.id },
                    'Error retrieving case details'
                );
                if (callback) {
                    callback({ error: 'Failed to retrieve case details' });
                }
            }
        }
    );

    /**
     * Handle attachment upload from agent
     */
    socket.on(
        'case:attachment:upload',
        async (
            data: {
                caseId: string;
                conversationId: string;
                file: string;
                fileName: string;
                mimeType: string;
                message?: string;
            },
            callback?: (response: {
                success: boolean;
                attachmentId?: string;
                messageId?: string;
                downloadUrl?: string;
                error?: string;
                errorCode?: string;
            }) => void
        ) => {
            try {
                const user = socket.data.user;
                const { caseId, conversationId, file, fileName, mimeType, message } = data;

                if (!caseId || !conversationId || !file || !fileName || !mimeType) {
                    if (callback) {
                        callback({ success: false, error: 'Missing required fields' });
                    }
                    return;
                }

                const hasAccess = await canAccessCase(socket, caseId);
                if (!hasAccess) {
                    if (callback) {
                        callback({
                            success: false,
                            error: 'Not authorized to upload to this case',
                        });
                    }
                    return;
                }

                const base64Data = file.replace(/^data:[^;]+;base64,/, '');
                const fileBuffer = Buffer.from(base64Data, 'base64');

                const result = await attachmentIngestionService.ingest({
                    file: fileBuffer,
                    fileName,
                    mimeType,
                    sizeBytes: fileBuffer.length,
                    channel: AttachmentSourceChannel.EMPLOYEE_PORTAL,
                    conversationId,
                    caseId,
                    uploadedByType: UploaderType.AGENT,
                    uploadedById: user.id,
                });

                if (!result.success) {
                    logger.warn(
                        { userId: user.id, caseId, error: result.error, code: result.errorCode },
                        'Agent attachment upload failed validation'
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

                const messageContent = message || `Attachment: ${fileName}`;
                const newMessage = await Message.create({
                    conversationId,
                    senderType: SenderType.AGENT,
                    senderId: user.id,
                    messageType: MessageType.DOCUMENT,
                    content: messageContent,
                    isInternalNote: false,
                });

                if (result.attachmentId) {
                    await attachmentIngestionService.linkToMessage(
                        result.attachmentId,
                        newMessage.id
                    );
                }

                logger.info(
                    {
                        userId: user.id,
                        caseId,
                        attachmentId: result.attachmentId,
                        messageId: newMessage.id,
                    },
                    'Agent attachment uploaded'
                );

                if (callback) {
                    callback({
                        success: true,
                        attachmentId: result.attachmentId,
                        messageId: newMessage.id,
                        downloadUrl: result.downloadUrl,
                    });
                }

                const caseData = await caseRepository.findById(caseId);
                const conversation = await conversationRepository.findById(conversationId);

                if (conversation && caseData) {
                    webChatAdapter.sendMessage(conversationId, {
                        id: newMessage.id,
                        content: messageContent,
                        messageType: MessageType.DOCUMENT,
                        senderType: SenderType.AGENT,
                        senderName: user.name,
                        timestamp: newMessage.createdAt,
                        attachments: result.attachmentId
                            ? [
                                  {
                                      id: result.attachmentId,
                                      fileName,
                                      sizeBytes: fileBuffer.length,
                                      downloadUrl: result.downloadUrl || '',
                                  },
                              ]
                            : [],
                    });
                }

                // Notify other agents subscribed to this case
                socketService.notifyNewMessage(caseId, {
                    id: newMessage.id,
                    caseId,
                    conversationId,
                    senderType: SenderType.AGENT,
                    senderId: user.id,
                    senderName: user.name,
                    content: messageContent,
                    isInternal: false,
                    attachment: result.attachmentId
                        ? {
                              id: result.attachmentId,
                              fileName,
                              originalName: fileName,
                              mimeType,
                              sizeBytes: fileBuffer.length,
                              downloadUrl: result.downloadUrl || '',
                          }
                        : null,
                    createdAt: newMessage.createdAt,
                });
            } catch (error) {
                logger.error({ error, userId: socket.data.user.id }, 'Error uploading attachment');
                if (callback) {
                    callback({ success: false, error: 'Failed to upload attachment' });
                }
            }
        }
    );
};
