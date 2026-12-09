import { BaseRepository, BaseRepositoryOptions } from './BaseRepository';
import { CaseNote, CaseNoteAttributes, CaseNoteCreationAttributes, User } from '../models';

export class CaseNoteRepository extends BaseRepository<
    CaseNote,
    CaseNoteAttributes,
    CaseNoteCreationAttributes
> {
    constructor() {
        super(CaseNote);
    }

    async createNote(
        caseId: string,
        content: string,
        createdBy: string | null,
        options?: {
            isInternal?: boolean;
            transaction?: BaseRepositoryOptions['transaction'];
        }
    ): Promise<CaseNote> {
        return this.create(
            {
                caseId,
                content,
                createdBy,
                isInternal: options?.isInternal ?? true,
            } as CaseNoteCreationAttributes,
            { transaction: options?.transaction }
        );
    }

    async findByCase(caseId: string, options?: { includeInternal?: boolean }): Promise<CaseNote[]> {
        const where: Record<string, unknown> = { caseId };

        if (options?.includeInternal === false) {
            where.isInternal = false;
        }

        return CaseNote.findAll({
            where,
            order: [['createdAt', 'DESC']],
            include: [
                {
                    model: User,
                    as: 'createdByUser',
                    attributes: ['id', 'firstName', 'lastName', 'role'],
                },
            ],
        });
    }

    async countByCase(caseId: string): Promise<number> {
        return CaseNote.count({ where: { caseId } });
    }

    async findLatestByCase(caseId: string): Promise<CaseNote | null> {
        return CaseNote.findOne({
            where: { caseId },
            order: [['createdAt', 'DESC']],
        });
    }
}

export const caseNoteRepository = new CaseNoteRepository();
