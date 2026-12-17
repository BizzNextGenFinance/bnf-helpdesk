import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { ChannelType, MessageType, SenderType } from '../../models/enums';
import { webChatAdapter, conversationChannelService } from '../../channels';
import { conversationRepository, messageRepository } from '../../repositories';
import { otpService } from '../../services/OtpService';
import { synoriqService } from '../../services/SynoriqService';
import { redis } from '../../connections/redis';
import { BusinessError, NotFound } from '../../common/error';
import logger from '../../common/logger';

const SYNORIQ_LOANS_TTL = 900; // 15 minutes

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
                throw new NotFound(
                    'Chat session not found. Please initialize a session first.',
                    'AE-CH003'
                );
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

            const conversation = await conversationRepository.findBySessionId(sessionId as string);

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
     * Validate customer by mobile - calls Synoriq to check if loans exist
     * POST /api/v1/customer/chat/validate-customer
     *
     * This is the first step in the auth flow:
     * 1. Customer provides mobile
     * 2. We check Synoriq for loans
     * 3. Store loan IDs in Redis (don't reveal to customer)
     * 4. Ask customer for their loan ID
     * 5. If loan ID matches, proceed to OTP
     */
    async validateCustomer(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { sessionId, customerMobile, customerName } = req.body;

            if (!customerMobile) {
                throw new BusinessError('Mobile number is required', 'AE-CH010');
            }

            const conversation = await conversationRepository.findBySessionId(sessionId);

            if (!conversation) {
                throw new NotFound('Chat session not found.', 'AE-CH003');
            }

            if (conversation.isAuthenticated) {
                throw new BusinessError('Session is already authenticated.', 'AE-CH005');
            }

            // Normalize mobile number
            const normalizedMobile = customerMobile.replace(/^\+91/, '').replace(/\D/g, '');

            // Update conversation with mobile and name
            await conversationRepository.update(conversation.id, {
                customerMobile: normalizedMobile,
                customerName: customerName || conversation.customerName,
            } as never);

            // Call Synoriq to get loans for this mobile
            logger.info(
                { sessionId, mobile: normalizedMobile },
                'Validating customer with Synoriq'
            );

            let loans: Array<{ loanApplicationNumber: string; status: string }> = [];
            try {
                loans = await synoriqService.getLoansByMobile(normalizedMobile);
            } catch (error) {
                logger.warn(
                    { error, mobile: normalizedMobile },
                    'Synoriq lookup failed, allowing flow to continue'
                );
                // Don't block the flow if Synoriq is unavailable
            }

            if (loans.length === 0) {
                // No loans found - customer may still be valid but no loans in system
                logger.info({ sessionId, mobile: normalizedMobile }, 'No loans found for mobile');

                res.status(200).json({
                    success: true,
                    data: {
                        validated: true,
                        hasLoans: false,
                        loanCount: 0,
                        message: 'Mobile number validated. No active loans found.',
                    },
                    meta: {
                        timestamp: new Date().toISOString(),
                    },
                });
                return;
            }

            // Store loan IDs in Redis for validation during OTP request
            const redisKey = `session:${sessionId}:synoriq:loans`;
            const loanIds = loans.map((l) => l.loanApplicationNumber);
            await redis.setex(redisKey, SYNORIQ_LOANS_TTL, JSON.stringify(loanIds));

            logger.info(
                { sessionId, mobile: normalizedMobile, loanCount: loans.length },
                'Customer validated with Synoriq, loans stored in Redis'
            );

            res.status(200).json({
                success: true,
                data: {
                    validated: true,
                    hasLoans: true,
                    loanCount: loans.length,
                    message: `Found ${loans.length} loan(s) for this mobile number.`,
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
     * Request OTP for customer authentication
     * POST /api/v1/customer/chat/request-otp
     *
     * Two flows:
     * 1. Customer with loans: loanId required, validated against Synoriq loans in Redis
     * 2. Customer without loans: skipLoanValidation=true, can raise general/staff/fraud complaints
     */
    async requestOtp(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { sessionId, customerMobile, customerName, loanId, skipLoanValidation } =
                req.body;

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

            // Check if validate_customer was called (loans stored in Redis)
            const redisKey = `session:${sessionId}:synoriq:loans`;
            const storedLoansRaw = await redis.get(redisKey);

            // Skip loan validation for non-loan customers
            if (skipLoanValidation) {
                logger.info(
                    { sessionId, customerMobile: mobileToUse },
                    'Non-loan customer flow - skipping loan validation'
                );
                // Store flag indicating this is a non-loan customer
                await redis.setex(
                    `session:${sessionId}:non_loan_customer`,
                    SYNORIQ_LOANS_TTL,
                    'true'
                );
            } else if (storedLoansRaw) {
                // Loans were found in validate_customer step - loan_id is REQUIRED
                const storedLoans: string[] = JSON.parse(storedLoansRaw);

                if (!loanId) {
                    logger.warn({ sessionId }, 'Loan ID required but not provided');
                    throw new BusinessError(
                        'Please provide your loan account number for verification. You can find this on your loan documents.',
                        'AE-CH012'
                    );
                }

                const normalizedLoanId = loanId.toUpperCase().trim();

                if (!storedLoans.includes(normalizedLoanId)) {
                    logger.warn(
                        { sessionId, providedLoanId: loanId, storedLoans },
                        'Loan ID does not match stored loans'
                    );
                    throw new BusinessError(
                        'The loan account number you provided does not match our records. Please check and try again.',
                        'AE-CH011'
                    );
                }

                // Store the validated loan ID for later use
                await redis.setex(
                    `session:${sessionId}:validated:loanId`,
                    SYNORIQ_LOANS_TTL,
                    normalizedLoanId
                );

                logger.info(
                    { sessionId, loanId: normalizedLoanId },
                    'Loan ID validated successfully'
                );
            }

            // Send OTP via OTP service
            const otpResult = await otpService.requestOtp(mobileToUse, nameToUse);

            if (!otpResult.success) {
                throw new BusinessError(otpResult.error || 'Failed to send OTP', 'AE-CH008');
            }

            logger.info(
                { sessionId, customerMobile: mobileToUse },
                'OTP requested for chat session'
            );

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
            const verificationResult = await otpService.verifyOtp(conversation.customerMobile, otp);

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

            logger.info(
                { sessionId, conversationId: conversation.id },
                'Chat session authenticated'
            );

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

            logger.info(
                { sessionId, conversationId: conversation.id, caseId },
                'Case linked to conversation'
            );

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
