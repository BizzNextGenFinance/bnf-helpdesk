import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { ChannelType, MessageType, SenderType } from '../../models/enums';
import {
    webChatAdapter,
    conversationChannelService,
} from '../../channels';
import { conversationRepository, messageRepository } from '../../repositories';
import { otpService } from '../../services/OtpService';
import { BusinessError, NotFound } from '../../common/error';
import logger from '../../common/logger';

/**
 * CustomerChatController
 *
 * Handles all customer-facing chat API endpoints for the web widget.
 * These endpoints don't require authentication - sessions are managed via sessionId.
 */
class CustomerChatController {
    /**
     * Initialize a new chat session
     * POST /api/v1/customer/chat/init
     */
    async initSession(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { sessionId: providedSessionId, customerMobile, customerName } = req.body;

            // Generate or use provided session ID
            const sessionId = providedSessionId || `webchat_${uuidv4()}`;

            // Check for existing session
            let conversation = await conversationRepository.findBySessionId(sessionId);

            if (!conversation) {
                // Create new conversation
                conversation = await conversationRepository.findOrCreateBySession(
                    sessionId,
                    ChannelType.WEB_CHAT,
                    customerMobile
                );

                // Update customer name if provided
                if (customerName) {
                    await conversationRepository.update(conversation.id, {
                        customerName,
                    } as never);
                }

                logger.info(
                    { sessionId, conversationId: conversation.id, customerMobile },
                    'New chat session initialized'
                );
            } else {
                logger.info(
                    { sessionId, conversationId: conversation.id },
                    'Existing chat session resumed'
                );
            }

            // Register with WebChat adapter for real-time updates
            webChatAdapter.updateSessionConversation(sessionId, conversation.id);

            res.status(200).json({
                success: true,
                data: {
                    sessionId,
                    conversationId: conversation.id,
                    isAuthenticated: conversation.isAuthenticated,
                    isAiHandling: conversation.isAiHandling,
                    customerName: conversation.customerName,
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * Send a message from customer
     * POST /api/v1/customer/chat/message
     */
    async sendMessage(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { sessionId, content, messageType } = req.body;

            // Find conversation by session
            const conversation = await conversationRepository.findBySessionId(sessionId);

            if (!conversation) {
                throw new NotFound('Chat session not found. Please initialize a session first.', 'AE-CH003');
            }

            if (!conversation.isActive) {
                throw new BusinessError('This chat session has ended.', 'AE-CH004');
            }

            // Process inbound message through channel service
            const result = await conversationChannelService.processInbound({
                channel: ChannelType.WEB_CHAT,
                sessionId,
                customerIdentifier: conversation.customerMobile,
                customerName: conversation.customerName || undefined,
                content,
                messageType: messageType || MessageType.TEXT,
                timestamp: new Date(),
                metadata: {},
            });

            logger.info(
                { sessionId, conversationId: conversation.id, messageId: result.messageId },
                'Customer message received'
            );

            res.status(200).json({
                success: true,
                data: {
                    messageId: result.messageId,
                    conversationId: result.conversationId,
                    response: result.response
                        ? {
                              content: result.response.content,
                              senderType: result.response.senderType,
                          }
                        : null,
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * Get conversation history
     * GET /api/v1/customer/chat/history
     */
    async getHistory(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { sessionId, beforeId, limit } = req.query;

            const conversation = await conversationRepository.findBySessionId(
                sessionId as string
            );

            if (!conversation) {
                throw new NotFound('Chat session not found.', 'AE-CH003');
            }

            const messages = await messageRepository.findByConversation(conversation.id, {
                limit: Number(limit) || 50,
                before: beforeId as string | undefined,
                includeInternalNotes: false, // Never show internal notes to customers
            });

            // Messages are fetched DESC (newest first) for pagination
            // Reverse to get chronological order (oldest first) for display
            const formattedMessages = messages.reverse().map((msg) => ({
                id: msg.id,
                content: msg.content,
                messageType: msg.messageType,
                senderType: msg.senderType,
                senderName: this.getSenderDisplayName(msg.senderType),
                createdAt: msg.createdAt,
                isRead: msg.isRead,
            }));

            const hasMore = messages.length === (Number(limit) || 50);

            res.status(200).json({
                success: true,
                data: {
                    conversationId: conversation.id,
                    messages: formattedMessages,
                    hasMore,
                },
                meta: {
                    timestamp: new Date().toISOString(),
                    count: messages.length,
                },
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * Request OTP for customer authentication
     * POST /api/v1/customer/chat/request-otp
     */
    async requestOtp(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { sessionId, customerMobile, customerName } = req.body;

            const conversation = await conversationRepository.findBySessionId(sessionId);

            if (!conversation) {
                throw new NotFound('Chat session not found.', 'AE-CH003');
            }

            if (conversation.isAuthenticated) {
                throw new BusinessError('Session is already authenticated.', 'AE-CH005');
            }

            // Determine mobile to use
            const mobileToUse = customerMobile || conversation.customerMobile;
            const nameToUse = customerName || conversation.customerName || 'Customer';

            // Update conversation with mobile number if provided
            if (customerMobile && customerMobile !== conversation.customerMobile) {
                await conversationRepository.update(conversation.id, {
                    customerMobile: customerMobile,
                    customerName: nameToUse,
                } as never);
            }

            // Send OTP via OTP service
            const otpResult = await otpService.requestOtp(mobileToUse, nameToUse);

            if (!otpResult.success) {
                throw new BusinessError(otpResult.error || 'Failed to send OTP', 'AE-CH008');
            }

            logger.info({ sessionId, customerMobile: mobileToUse }, 'OTP requested for chat session');

            res.status(200).json({
                success: true,
                data: {
                    message: 'OTP sent successfully to your mobile number.',
                    expiresInSeconds: 300, // 5 minutes
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * Verify OTP and authenticate customer
     * POST /api/v1/customer/chat/verify-otp
     */
    async verifyOtp(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { sessionId, otp } = req.body;

            const conversation = await conversationRepository.findBySessionId(sessionId);

            if (!conversation) {
                throw new NotFound('Chat session not found.', 'AE-CH003');
            }

            if (conversation.isAuthenticated) {
                throw new BusinessError('Session is already authenticated.', 'AE-CH005');
            }

            // Verify OTP
            const verificationResult = await otpService.verifyOtp(
                conversation.customerMobile,
                otp
            );

            if (!verificationResult.valid) {
                throw new BusinessError(verificationResult.reason || 'Invalid OTP', 'AE-CH006');
            }

            // Mark conversation as authenticated
            // For now, use mobile as customerId - in future, integrate with Synoriq to get real customer ID
            const customerId = conversation.customerMobile;
            const customerName = verificationResult.name || conversation.customerName || 'Customer';

            await conversationRepository.markAuthenticated(
                conversation.id,
                customerId,
                customerName
            );

            logger.info({ sessionId, conversationId: conversation.id }, 'Chat session authenticated');

            res.status(200).json({
                success: true,
                data: {
                    authenticated: true,
                    customerId,
                    customerName,
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * End the chat session
     * POST /api/v1/customer/chat/end
     */
    async endSession(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { sessionId } = req.body;

            const conversation = await conversationRepository.findBySessionId(sessionId);

            if (!conversation) {
                throw new NotFound('Chat session not found.', 'AE-CH003');
            }

            if (!conversation.isActive) {
                throw new BusinessError('Chat session is already ended.', 'AE-CH007');
            }

            // End the conversation
            await conversationChannelService.endConversation(conversation.id);

            // Unregister from WebChat adapter
            webChatAdapter.unregisterSocket(sessionId);

            logger.info({ sessionId, conversationId: conversation.id }, 'Chat session ended');

            res.status(200).json({
                success: true,
                data: {
                    message: 'Chat session ended successfully.',
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * Get session status
     * GET /api/v1/customer/chat/status
     */
    async getStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const sessionId = (req.query.sessionId || req.body.sessionId) as string;

            const conversation = await conversationRepository.findBySessionId(sessionId);

            if (!conversation) {
                throw new NotFound('Chat session not found.', 'AE-CH003');
            }

            res.status(200).json({
                success: true,
                data: {
                    conversationId: conversation.id,
                    isActive: conversation.isActive,
                    isAuthenticated: conversation.isAuthenticated,
                    isAiHandling: conversation.isAiHandling,
                    hasCase: !!conversation.caseId,
                    caseId: conversation.caseId,
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * Link a case to a conversation
     * POST /api/v1/customer/chat/link-case
     * Used by AI Engine after creating a case via tool
     */
    async linkCase(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { sessionId, caseId } = req.body;

            const conversation = await conversationRepository.findBySessionId(sessionId);

            if (!conversation) {
                throw new NotFound('Chat session not found.', 'AE-CH003');
            }

            await conversationRepository.linkToCase(conversation.id, caseId);

            logger.info({ sessionId, conversationId: conversation.id, caseId }, 'Case linked to conversation');

            res.status(200).json({
                success: true,
                data: {
                    conversationId: conversation.id,
                    caseId,
                    message: 'Case linked successfully',
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    private getSenderDisplayName(senderType: SenderType): string {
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
}

export const customerChatController = new CustomerChatController();
