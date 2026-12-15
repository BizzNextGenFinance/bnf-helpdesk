import {
    MessageType,
    SenderType,
    ChannelType,
    ConversationResolutionType,
} from '../../models/enums';
import { UnifiedInboundMessage, OutboundMessage, DeliveryResult } from '../interfaces';
import { channelRouter } from '../router';
import {
    conversationRepository,
    messageRepository,
    caseRepository,
    userRepository,
} from '../../repositories';
import { aiService } from '../../services/AIService';
import { systemSettingsService } from '../../services/SystemSettingsService';
import { socketService } from '../../services/SocketService';
import { webChatAdapter } from '../adapters';
import logger from '../../common/logger';
import { BusinessError } from '../../common/error';
import { emitNotificationEvent } from '../../events/notificationEvents';

/**
 * Result of processing an inbound message
 */
export interface InboundProcessResult {
    conversationId: string;
    messageId: string;
    response?: {
        content: string;
        senderType: SenderType;
        requiresHandover: boolean;
        handoverReason?: string;
    };
    caseId?: string;
    isNewConversation: boolean;
}

/**
 * Options for sending outbound message
 */
export interface SendMessageOptions {
    conversationId: string;
    content: string;
    senderType: SenderType;
    senderId?: string;
    senderName?: string;
    messageType?: MessageType;
    metadata?: Record<string, unknown>;
}

/**
 * ConversationChannelService
 *
 * Central service for handling conversations across all channels.
 * This is the main entry point for:
 * - Processing inbound messages from any channel
 * - Sending outbound messages to the appropriate channel
 * - Managing conversation state
 * - Coordinating AI responses and human handover
 */
class ConversationChannelService {
    /**
     * Process an inbound message from any channel
     */
    async processInbound(message: UnifiedInboundMessage): Promise<InboundProcessResult> {
        logger.info(
            {
                channel: message.channel,
                sessionId: message.sessionId,
                customerIdentifier: message.customerIdentifier,
            },
            'Processing inbound message'
        );

        // Find or create conversation
        const conversation = await conversationRepository.findOrCreateBySession(
            message.sessionId,
            message.channel,
            message.customerIdentifier
        );

        const isNewConversation = !conversation.lastMessageAt;

        // Update customer name if provided
        if (message.customerName && !conversation.customerName) {
            await conversationRepository.update(conversation.id, {
                customerName: message.customerName,
            } as never);
        }

        // Store the inbound message
        const storedMessage = await messageRepository.createMessage(
            conversation.id,
            SenderType.CUSTOMER,
            message.content,
            {
                messageType: message.messageType,
                externalId: message.metadata.externalMessageId,
            }
        );

        // Update conversation last message time
        await conversationRepository.updateLastMessageAt(conversation.id);

        const result: InboundProcessResult = {
            conversationId: conversation.id,
            messageId: storedMessage.id,
            isNewConversation,
            caseId: conversation.caseId || undefined,
        };

        // If NOT AI handling (human handoff), emit to agent via socket and email
        if (!conversation.isAiHandling && conversation.caseId) {
            socketService.notifyNewMessage(conversation.caseId, {
                id: storedMessage.id,
                caseId: conversation.caseId,
                conversationId: conversation.id,
                senderType: SenderType.CUSTOMER,
                senderId: conversation.customerId || '',
                senderName: conversation.customerName || message.customerName || 'Customer',
                content: message.content,
                isInternal: false,
                createdAt: storedMessage.createdAt,
            });

            logger.info(
                { caseId: conversation.caseId, messageId: storedMessage.id },
                'Customer message emitted to agent via socket'
            );

            // Send email notification to agent if they're using email (has emailThreadId)
            try {
                const caseData = await caseRepository.findById(conversation.caseId);
                if (caseData?.emailThreadId && caseData.assignedTo && caseData.humanHandover) {
                    const agent = await userRepository.findById(caseData.assignedTo);
                    if (agent?.email) {
                        emitNotificationEvent('case:customer_message', {
                            caseId: caseData.id,
                            caseNumber: caseData.caseNumber,
                            customerId: conversation.customerId || undefined,
                            customerName:
                                conversation.customerName || message.customerName || 'Customer',
                            customerMessage: message.content,
                            agentId: caseData.assignedTo,
                            agentEmail: agent.email,
                            emailThreadId: caseData.emailThreadId,
                            categoryName: undefined,
                        });

                        logger.info(
                            { caseId: caseData.id, agentEmail: agent.email },
                            'Customer message notification sent to agent via email'
                        );
                    }
                }
            } catch (emailError) {
                logger.error(
                    { error: emailError, caseId: conversation.caseId },
                    'Failed to send customer message email notification'
                );
            }
        }

        // If AI is handling, generate AI response (if AI is globally enabled)
        if (conversation.isAiHandling) {
            // Check if AI is globally enabled (kill switch)
            const aiEnabled = await systemSettingsService.isAIEnabled();

            if (!aiEnabled) {
                logger.info(
                    { conversationId: conversation.id },
                    'AI is globally disabled - showing unavailable message'
                );

                // Send unavailable message (no handover - emergency kill switch mode)
                const unavailableMessage =
                    'Our chat support is temporarily unavailable. ' +
                    'Please try again later or contact us at 1800-XXX-XXXX for immediate assistance. ' +
                    'We apologize for the inconvenience.';

                await this.sendMessage({
                    conversationId: conversation.id,
                    content: unavailableMessage,
                    senderType: SenderType.SYSTEM,
                    senderName: 'System',
                });

                result.response = {
                    content: unavailableMessage,
                    senderType: SenderType.SYSTEM,
                    requiresHandover: false,
                    handoverReason: undefined,
                };

                return result;
            }

            try {
                // Send typing indicator for WebChat
                if (conversation.channel === ChannelType.WEB_CHAT) {
                    webChatAdapter.sendTypingIndicator(conversation.id, true, 'AI Assistant');
                }

                const aiResponse = await this.generateAIResponse(conversation.id, message);
                result.response = aiResponse;

                // Stop typing indicator
                if (conversation.channel === ChannelType.WEB_CHAT) {
                    webChatAdapter.sendTypingIndicator(conversation.id, false);
                }

                // Send AI response back through the channel
                if (aiResponse) {
                    await this.sendMessage({
                        conversationId: conversation.id,
                        content: aiResponse.content,
                        senderType: SenderType.AI,
                        senderName: 'AI Assistant',
                        metadata: {
                            sources: aiResponse.sources,
                            confidence: aiResponse.confidence,
                            intent: aiResponse.intent,
                        },
                    });
                }
            } catch (error) {
                // Stop typing indicator on error
                if (conversation.channel === ChannelType.WEB_CHAT) {
                    webChatAdapter.sendTypingIndicator(conversation.id, false);
                }
                logger.error({ error, conversationId: conversation.id }, 'AI response failed');
                // Don't fail the whole operation if AI fails
            }
        }

        return result;
    }

    /**
     * Send a message through the appropriate channel
     */
    async sendMessage(options: SendMessageOptions): Promise<DeliveryResult> {
        const conversation = await conversationRepository.findById(options.conversationId);

        if (!conversation) {
            throw new BusinessError('Conversation not found', 'AE-CH002');
        }

        // Store the message in database
        const storedMessage = await messageRepository.createMessage(
            options.conversationId,
            options.senderType,
            options.content,
            {
                senderId: options.senderId,
                messageType: options.messageType || MessageType.TEXT,
                metadata: options.metadata as import('../../models').MessageMetadata,
            }
        );

        // Update conversation last message time
        await conversationRepository.updateLastMessageAt(options.conversationId);

        // Increment message counts for analytics
        if (options.senderType === SenderType.AI) {
            await conversationRepository.incrementAiMessageCount(options.conversationId);
        } else if (options.senderType === SenderType.AGENT) {
            await conversationRepository.incrementAgentMessageCount(options.conversationId);
        }

        // Build outbound message
        const outboundMessage: OutboundMessage = {
            conversationId: options.conversationId,
            messageId: storedMessage.id,
            channel: conversation.channel,
            recipientIdentifier: conversation.customerMobile,
            recipientName: conversation.customerName || undefined,
            content: options.content,
            senderType: options.senderType,
            senderName: options.senderName,
            messageType: options.messageType || MessageType.TEXT,
            metadata: {
                caseId: conversation.caseId || undefined,
                ...options.metadata,
            },
        };

        // Route through channel router
        const result = await channelRouter.routeOutbound(outboundMessage);

        if (!result.success) {
            logger.error(
                {
                    conversationId: options.conversationId,
                    channel: conversation.channel,
                    error: result.error,
                },
                'Failed to deliver message'
            );
        }

        return result;
    }

    /**
     * Send a message to a specific conversation with retry
     */
    async sendMessageWithRetry(
        options: SendMessageOptions,
        maxRetries: number = 3
    ): Promise<DeliveryResult> {
        const conversation = await conversationRepository.findById(options.conversationId);

        if (!conversation) {
            throw new BusinessError('Conversation not found', 'AE-CH002');
        }

        // Store the message first
        const storedMessage = await messageRepository.createMessage(
            options.conversationId,
            options.senderType,
            options.content,
            {
                senderId: options.senderId,
                messageType: options.messageType || MessageType.TEXT,
            }
        );

        await conversationRepository.updateLastMessageAt(options.conversationId);

        const outboundMessage: OutboundMessage = {
            conversationId: options.conversationId,
            messageId: storedMessage.id,
            channel: conversation.channel,
            recipientIdentifier: conversation.customerMobile,
            recipientName: conversation.customerName || undefined,
            content: options.content,
            senderType: options.senderType,
            senderName: options.senderName,
            messageType: options.messageType || MessageType.TEXT,
            metadata: {
                caseId: conversation.caseId || undefined,
                ...options.metadata,
            },
        };

        return channelRouter.routeOutboundWithRetry(outboundMessage, maxRetries);
    }

    /**
     * Handover conversation from AI to human agent
     */
    async handoverToAgent(conversationId: string, reason: string, agentId?: string): Promise<void> {
        const conversation = await conversationRepository.findById(conversationId);

        if (!conversation) {
            throw new BusinessError('Conversation not found', 'AE-CH002');
        }

        // Create a case if one doesn't exist
        // Note: Case creation requires a category. For now, we'll skip auto-creation
        // and let the agent create the case when they accept the handover.
        // This can be enhanced to auto-select a default category for handovers.
        if (!conversation.caseId) {
            logger.info(
                { conversationId },
                'No case linked to conversation - agent will create case on handover'
            );
        }

        // Mark handover in conversation
        await conversationRepository.markHandoverToAgent(conversationId, agentId || null, reason);

        // Update resolution type to indicate this will be agent-resolved
        await conversationRepository.setResolutionType(
            conversationId,
            ConversationResolutionType.AGENT_RESOLVED
        );

        // Notify customer about handover
        await this.sendMessage({
            conversationId,
            content: 'You are being connected to a support agent. Please wait a moment.',
            senderType: SenderType.SYSTEM,
            senderName: 'System',
        });

        logger.info({ conversationId, reason, agentId }, 'Conversation handed over to agent');
    }

    /**
     * Generate AI response for a message
     */
    private async generateAIResponse(
        conversationId: string,
        message: UnifiedInboundMessage
    ): Promise<
        | {
              content: string;
              senderType: SenderType;
              requiresHandover: boolean;
              handoverReason?: string;
              sources?: string[];
              confidence?: number;
              intent?: string;
          }
        | undefined
    > {
        const conversation = await conversationRepository.findWithMessages(conversationId);

        if (!conversation) {
            return undefined;
        }

        // Get conversation history for context
        const messages = await messageRepository.findByConversation(conversationId, {
            limit: 10,
        });

        logger.info(
            { conversationId, messageCount: messages.length },
            'Fetched conversation history for AI'
        );

        const conversationHistory = messages.reverse().map((msg) => ({
            role: this.mapSenderTypeToRole(msg.senderType),
            content: msg.content,
            timestamp: msg.createdAt,
        }));

        logger.debug(
            {
                conversationHistory: conversationHistory.map((m) => ({
                    role: m.role,
                    content: m.content.substring(0, 50),
                })),
            },
            'Conversation history being sent to AI'
        );

        try {
            const aiResult = await aiService.generateResponse({
                sessionId: message.sessionId,
                conversationId: conversation.id,
                isAuthenticated: conversation.isAuthenticated,
                customerId: conversation.customerId || undefined,
                customerName: conversation.customerName || 'Customer',
                customerMobile: conversation.customerMobile,
                message: message.content,
                channel: conversation.channel,
                conversationHistory,
            });

            // Log implicit complaint detection (RBI compliance - audit trail)
            if (aiResult.complaintDetected) {
                logger.info(
                    {
                        conversationId,
                        intent: aiResult.intent,
                        complaintDetected: true,
                        complaintSignals: aiResult.complaintSignals,
                        caseCreated: aiResult.caseCreated,
                        isAuthenticated: conversation.isAuthenticated,
                    },
                    'Implicit complaint detected - RBI compliance logging'
                );

                // If complaint detected but no case created (e.g., customer not authenticated)
                // This is tracked for follow-up - authentication flow should complete first
                if (!aiResult.caseCreated && !conversation.isAuthenticated) {
                    logger.warn(
                        {
                            conversationId,
                            complaintSignals: aiResult.complaintSignals,
                        },
                        'Implicit complaint detected but customer not authenticated - case creation pending'
                    );
                }
            }

            // Sanitize AI response - remove any leaked thinking tags or internal markers
            const sanitizedContent = this.sanitizeAIResponse(aiResult.response);

            return {
                content: sanitizedContent,
                senderType: SenderType.AI,
                requiresHandover: aiResult.requiresHumanReview || false,
                handoverReason: aiResult.requiresHumanReview
                    ? 'AI confidence below threshold'
                    : undefined,
                sources: aiResult.sources,
                confidence: aiResult.confidence,
                intent: aiResult.intent,
            };
        } catch (error) {
            logger.error({ error, conversationId }, 'AI response generation failed');
            return {
                content:
                    'I apologize, but I am having trouble processing your request. Let me connect you with a support agent.',
                senderType: SenderType.AI,
                requiresHandover: true,
                handoverReason: 'AI service error',
            };
        }
    }

    /**
     * Get conversation by ID
     */
    async getConversation(conversationId: string) {
        return conversationRepository.findById(conversationId);
    }

    /**
     * Get conversation by session ID
     */
    async getConversationBySession(sessionId: string) {
        return conversationRepository.findBySessionId(sessionId);
    }

    /**
     * Get conversation messages
     */
    async getMessages(conversationId: string, options?: { limit?: number; before?: string }) {
        return messageRepository.findByConversation(conversationId, {
            limit: options?.limit || 50,
            before: options?.before,
        });
    }

    /**
     * Mark conversation as ended
     */
    async endConversation(
        conversationId: string,
        resolutionType?: ConversationResolutionType
    ): Promise<void> {
        // If no resolution type provided, determine from conversation state
        if (!resolutionType) {
            const conversation = await conversationRepository.findById(conversationId);
            if (conversation) {
                if (conversation.isAiHandling) {
                    resolutionType = ConversationResolutionType.AI_RESOLVED;
                } else {
                    // Check if case was escalated
                    if (conversation.caseId) {
                        const caseData = await caseRepository.findById(conversation.caseId);
                        if (caseData?.isEscalated) {
                            resolutionType = ConversationResolutionType.ESCALATED;
                        } else {
                            resolutionType = ConversationResolutionType.AGENT_RESOLVED;
                        }
                    } else {
                        resolutionType = ConversationResolutionType.AGENT_RESOLVED;
                    }
                }
            }
        }
        await conversationRepository.markEnded(conversationId, resolutionType);
        logger.info({ conversationId, resolutionType }, 'Conversation ended');
    }

    /**
     * Mark conversation as abandoned (customer left without resolution)
     */
    async markAbandoned(conversationId: string): Promise<void> {
        await conversationRepository.markEnded(
            conversationId,
            ConversationResolutionType.ABANDONED
        );
        logger.info({ conversationId }, 'Conversation marked as abandoned');
    }

    /**
     * Map SenderType to AI context role
     */
    private mapSenderTypeToRole(senderType: SenderType): 'customer' | 'agent' | 'ai' {
        switch (senderType) {
            case SenderType.CUSTOMER:
                return 'customer';
            case SenderType.AGENT:
                return 'agent';
            case SenderType.AI:
            case SenderType.SYSTEM:
            default:
                return 'ai';
        }
    }

    /**
     * Sanitize AI response to remove any leaked internal markers
     * Defense-in-depth: AI Engine should already strip these, but we double-check
     */
    private sanitizeAIResponse(response: string): string {
        // Remove thinking tags and their contents
        let sanitized = response.replace(/<thinking>[\s\S]*?<\/thinking>\s*/gi, '');

        // Remove any other common LLM internal markers
        sanitized = sanitized.replace(/<scratchpad>[\s\S]*?<\/scratchpad>\s*/gi, '');
        sanitized = sanitized.replace(/<internal>[\s\S]*?<\/internal>\s*/gi, '');

        return sanitized.trim();
    }
}

export const conversationChannelService = new ConversationChannelService();
