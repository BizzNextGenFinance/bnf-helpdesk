import { Op, literal } from 'sequelize';
import { BaseRepository, BaseRepositoryOptions } from './BaseRepository';
import {
    Conversation,
    ConversationAttributes,
    ConversationCreationAttributes,
    ChannelType,
    ConversationResolutionType,
    User,
    Case,
    Message,
} from '../models';

export class ConversationRepository extends BaseRepository<
    Conversation,
    ConversationAttributes,
    ConversationCreationAttributes
> {
    constructor() {
        super(Conversation);
    }

    async findBySessionId(
        sessionId: string,
        options?: BaseRepositoryOptions
    ): Promise<Conversation | null> {
        return this.findOne({ sessionId } as never, options);
    }

    async findByCaseId(
        caseId: string,
        options?: BaseRepositoryOptions
    ): Promise<Conversation | null> {
        return this.findOne({ caseId } as never, options);
    }

    async findByCustomerMobile(
        mobile: string,
        options?: BaseRepositoryOptions
    ): Promise<Conversation[]> {
        return this.findMany({ customerMobile: mobile } as never, options);
    }

    async findActive(options?: BaseRepositoryOptions): Promise<Conversation[]> {
        return this.findMany({ isActive: true } as never, options);
    }

    async findActiveByHandler(
        userId: string,
        options?: BaseRepositoryOptions
    ): Promise<Conversation[]> {
        return this.findMany({ handledBy: userId, isActive: true } as never, options);
    }

    async findOrCreateBySession(
        sessionId: string,
        channel: ChannelType,
        customerMobile: string,
        options?: BaseRepositoryOptions
    ): Promise<Conversation> {
        const existing = await this.findBySessionId(sessionId, options);
        if (existing) return existing;

        return this.create(
            {
                sessionId,
                channel,
                customerMobile,
                isActive: true,
                isAiHandling: true,
            } as ConversationCreationAttributes,
            options
        );
    }

    async markAuthenticated(
        conversationId: string,
        customerId: string,
        customerName: string,
        options?: BaseRepositoryOptions
    ): Promise<void> {
        await this.update(
            conversationId,
            {
                customerId,
                customerName,
                isAuthenticated: true,
                authenticatedAt: new Date(),
            } as never,
            options
        );
    }

    async markHandoverToAgent(
        conversationId: string,
        agentId: string | null,
        reason: string,
        options?: BaseRepositoryOptions
    ): Promise<void> {
        const updateData: Record<string, unknown> = {
            isAiHandling: false,
            aiHandoverAt: new Date(),
            handoverReason: reason,
        };

        // Only set handledBy if agentId is provided and not empty
        if (agentId && agentId.trim() !== '') {
            updateData.handledBy = agentId;
        }

        await this.update(conversationId, updateData as never, options);
    }

    async markEnded(
        conversationId: string,
        resolutionType?: ConversationResolutionType,
        options?: BaseRepositoryOptions
    ): Promise<void> {
        await this.update(
            conversationId,
            {
                isActive: false,
                endedAt: new Date(),
                resolvedAt: new Date(),
                ...(resolutionType && { resolutionType }),
            } as never,
            options
        );
    }

    async setResolutionType(
        conversationId: string,
        resolutionType: ConversationResolutionType,
        options?: BaseRepositoryOptions
    ): Promise<void> {
        await this.update(
            conversationId,
            {
                resolutionType,
                resolvedAt: new Date(),
            } as never,
            options
        );
    }

    async incrementAiMessageCount(
        conversationId: string,
        options?: BaseRepositoryOptions
    ): Promise<void> {
        await Conversation.update(
            { aiMessagesCount: literal('ai_messages_count + 1') },
            { where: { id: conversationId }, transaction: options?.transaction }
        );
    }

    async incrementAgentMessageCount(
        conversationId: string,
        options?: BaseRepositoryOptions
    ): Promise<void> {
        await Conversation.update(
            { agentMessagesCount: literal('agent_messages_count + 1') },
            { where: { id: conversationId }, transaction: options?.transaction }
        );
    }

    async linkToCase(
        conversationId: string,
        caseId: string,
        options?: BaseRepositoryOptions
    ): Promise<void> {
        await this.update(conversationId, { caseId } as never, options);
    }

    async updateLastMessageAt(
        conversationId: string,
        options?: BaseRepositoryOptions
    ): Promise<void> {
        await this.update(conversationId, { lastMessageAt: new Date() } as never, options);
    }

    async findWithMessages(conversationId: string): Promise<Conversation | null> {
        return Conversation.findByPk(conversationId, {
            include: [
                { model: Case, as: 'case' },
                { model: User, as: 'handler', attributes: { exclude: ['passwordHash'] } },
                {
                    model: Message,
                    as: 'messages',
                    limit: 50,
                    order: [['createdAt', 'DESC']],
                },
            ],
        });
    }

    async findByCaseIds(caseIds: string[]): Promise<Map<string, string>> {
        if (caseIds.length === 0) {
            return new Map();
        }

        const conversations = await Conversation.findAll({
            where: {
                caseId: { [Op.in]: caseIds },
            },
            attributes: ['id', 'caseId'],
            raw: true,
        });

        const caseToConversation = new Map<string, string>();
        for (const conv of conversations) {
            if (conv.caseId) {
                caseToConversation.set(conv.caseId, conv.id);
            }
        }

        return caseToConversation;
    }
}

export const conversationRepository = new ConversationRepository();
