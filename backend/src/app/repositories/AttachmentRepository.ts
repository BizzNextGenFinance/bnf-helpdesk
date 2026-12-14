import { Op } from 'sequelize';
import { BaseRepository, BaseRepositoryOptions } from './BaseRepository';
import { Attachment, AttachmentAttributes, AttachmentCreationAttributes, User } from '../models';

export class AttachmentRepository extends BaseRepository<
    Attachment,
    AttachmentAttributes,
    AttachmentCreationAttributes
> {
    constructor() {
        super(Attachment);
    }

    async findByCase(caseId: string, options?: BaseRepositoryOptions): Promise<Attachment[]> {
        return Attachment.findAll({
            where: { caseId, deletedAt: null },
            include: [
                {
                    model: User,
                    as: 'uploader',
                    attributes: ['id', 'firstName', 'lastName'],
                },
            ],
            order: [['createdAt', 'DESC']],
            transaction: options?.transaction,
        });
    }

    async findByMessage(messageId: string, options?: BaseRepositoryOptions): Promise<Attachment[]> {
        return Attachment.findAll({
            where: { messageId, deletedAt: null },
            order: [['createdAt', 'DESC']],
            transaction: options?.transaction,
        });
    }

    async findByConversation(
        conversationId: string,
        options?: BaseRepositoryOptions
    ): Promise<Attachment[]> {
        const { Message } = await import('../models');

        const messages = await Message.findAll({
            where: { conversationId },
            attributes: ['id'],
            transaction: options?.transaction,
        });

        const messageIds = messages.map((m) => m.id);

        if (messageIds.length === 0) return [];

        return Attachment.findAll({
            where: {
                messageId: { [Op.in]: messageIds },
                deletedAt: null,
            },
            order: [['createdAt', 'DESC']],
            transaction: options?.transaction,
        });
    }

    async countByCase(caseId: string): Promise<number> {
        return Attachment.count({ where: { caseId, deletedAt: null } });
    }

    async softDelete(id: string, options?: BaseRepositoryOptions): Promise<void> {
        await Attachment.update(
            { deletedAt: new Date() },
            { where: { id }, transaction: options?.transaction }
        );
    }

    async update(
        id: string,
        data: Partial<AttachmentAttributes>,
        options?: BaseRepositoryOptions
    ): Promise<Attachment> {
        await Attachment.update(data, {
            where: { id },
            transaction: options?.transaction,
        });
        const updated = await this.findById(id, options);
        if (!updated) throw new Error('Attachment not found after update');
        return updated;
    }
}

export const attachmentRepository = new AttachmentRepository();
