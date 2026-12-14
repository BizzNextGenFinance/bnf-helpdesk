import { Op } from 'sequelize';
import { BaseRepository, BaseRepositoryOptions } from './BaseRepository';
import {
    Message,
    MessageAttributes,
    MessageCreationAttributes,
    MessageMetadata,
    SenderType,
    MessageType,
    User,
    Attachment,
} from '../models';

export class MessageRepository extends BaseRepository<
    Message,
    MessageAttributes,
    MessageCreationAttributes
> {
    constructor() {
        super(Message);
    }

    async findByConversation(
        conversationId: string,
        options?: {
            includeInternalNotes?: boolean;
            includeAttachments?: boolean;
            limit?: number;
            before?: string;
        }
    ): Promise<Message[]> {
        const where: Record<string, unknown> = { conversationId };

        if (!options?.includeInternalNotes) {
            where.isInternalNote = false;
        }

        if (options?.before) {
            const beforeMessage = await this.findById(options.before);
            if (beforeMessage) {
                where.createdAt = { [Op.lt]: beforeMessage.createdAt };
            }
        }

        const include: Array<{
            model: typeof User | typeof Attachment;
            as: string;
            attributes?: string[];
            where?: Record<string, unknown>;
            required?: boolean;
        }> = [
            {
                model: User,
                as: 'sender',
                attributes: ['id', 'firstName', 'lastName'],
                required: false,
            },
        ];

        if (options?.includeAttachments !== false) {
            include.push({
                model: Attachment,
                as: 'attachments',
                attributes: ['id', 'fileName', 'originalName', 'mimeType', 'sizeBytes'],
                where: { deletedAt: null },
                required: false,
            });
        }

        return Message.findAll({
            where,
            order: [['createdAt', 'DESC']],
            limit: options?.limit || 50,
            include,
        });
    }

    async createMessage(
        conversationId: string,
        senderType: SenderType,
        content: string,
        options?: {
            senderId?: string;
            messageType?: MessageType;
            isInternalNote?: boolean;
            externalId?: string;
            templateId?: string;
            templateData?: Record<string, unknown>;
            metadata?: MessageMetadata;
            transaction?: BaseRepositoryOptions['transaction'];
        }
    ): Promise<Message> {
        return this.create(
            {
                conversationId,
                senderType,
                content,
                messageType: options?.messageType || MessageType.TEXT,
                senderId: options?.senderId,
                isInternalNote: options?.isInternalNote || false,
                externalId: options?.externalId,
                templateId: options?.templateId,
                templateData: options?.templateData,
                metadata: options?.metadata || null,
            } as MessageCreationAttributes,
            { transaction: options?.transaction }
        );
    }

    async markDelivered(messageId: string, options?: BaseRepositoryOptions): Promise<void> {
        await this.update(
            messageId,
            {
                isDelivered: true,
                deliveredAt: new Date(),
            } as never,
            options
        );
    }

    async markRead(messageId: string, options?: BaseRepositoryOptions): Promise<void> {
        await this.update(
            messageId,
            {
                isRead: true,
                readAt: new Date(),
            } as never,
            options
        );
    }

    async markAllAsReadByConversation(
        conversationId: string,
        options?: BaseRepositoryOptions
    ): Promise<number> {
        const [affectedCount] = await Message.update(
            { isRead: true, readAt: new Date() },
            {
                where: {
                    conversationId,
                    senderType: SenderType.CUSTOMER,
                    [Op.or]: [{ isRead: false }, { isRead: null }],
                    isInternalNote: false,
                },
                transaction: options?.transaction,
            }
        );
        return affectedCount;
    }

    async countByConversation(
        conversationId: string,
        options?: BaseRepositoryOptions
    ): Promise<number> {
        return this.count({ conversationId } as never, options);
    }

    async findLatestByConversation(conversationId: string): Promise<Message | null> {
        return Message.findOne({
            where: { conversationId },
            order: [['createdAt', 'DESC']],
        });
    }

    async countUnreadByConversation(conversationId: string): Promise<number> {
        return this.count({
            conversationId,
            senderType: SenderType.CUSTOMER,
            [Op.or as unknown as string]: [{ isRead: false }, { isRead: null }],
            isInternalNote: false,
        } as never);
    }

    async countUnreadByConversations(conversationIds: string[]): Promise<Map<string, number>> {
        if (conversationIds.length === 0) {
            return new Map();
        }

        const results = await Message.findAll({
            where: {
                conversationId: { [Op.in]: conversationIds },
                senderType: SenderType.CUSTOMER,
                [Op.or]: [{ isRead: false }, { isRead: null }],
                isInternalNote: false,
            },
            attributes: [
                'conversationId',
                [Message.sequelize!.fn('COUNT', Message.sequelize!.col('id')), 'count'],
            ],
            group: ['conversationId'],
            raw: true,
        });

        const countMap = new Map<string, number>();
        for (const row of results as unknown as { conversationId: string; count: string }[]) {
            countMap.set(row.conversationId, parseInt(row.count, 10));
        }

        return countMap;
    }
}

export const messageRepository = new MessageRepository();
