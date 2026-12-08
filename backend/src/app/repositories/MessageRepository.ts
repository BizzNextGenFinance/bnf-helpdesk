import { Op } from 'sequelize';
import { BaseRepository, BaseRepositoryOptions } from './BaseRepository';
import {
    Message,
    MessageAttributes,
    MessageCreationAttributes,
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

        const include: Array<{ model: typeof User | typeof Attachment; as: string; attributes?: string[]; where?: Record<string, unknown>; required?: boolean }> = [
            { model: User, as: 'sender', attributes: ['id', 'firstName', 'lastName'], required: false },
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
}

export const messageRepository = new MessageRepository();
