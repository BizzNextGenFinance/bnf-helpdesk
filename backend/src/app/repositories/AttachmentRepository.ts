import { BaseRepository, BaseRepositoryOptions } from './BaseRepository';
import {
    Attachment,
    AttachmentAttributes,
    AttachmentCreationAttributes,
    User,
} from '../models';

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
            where: { caseId },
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
            where: { messageId },
            order: [['createdAt', 'DESC']],
            transaction: options?.transaction,
        });
    }

    async countByCase(caseId: string): Promise<number> {
        return Attachment.count({ where: { caseId } });
    }
}

export const attachmentRepository = new AttachmentRepository();
