import { BaseRepository, BaseRepositoryOptions } from './BaseRepository';
import {
    CaseStatusHistory,
    CaseStatusHistoryAttributes,
    CaseStatusHistoryCreationAttributes,
    CaseStatus,
    User,
} from '../models';

export class CaseStatusHistoryRepository extends BaseRepository<
    CaseStatusHistory,
    CaseStatusHistoryAttributes,
    CaseStatusHistoryCreationAttributes
> {
    constructor() {
        super(CaseStatusHistory);
    }

    async createEntry(
        caseId: string,
        fromStatus: CaseStatus | null,
        toStatus: CaseStatus,
        changedBy: string | null,
        options?: {
            isSystem?: boolean;
            reason?: string;
            notes?: string;
            transaction?: BaseRepositoryOptions['transaction'];
        }
    ): Promise<CaseStatusHistory> {
        return this.create(
            {
                caseId,
                fromStatus,
                toStatus,
                changedBy,
                isSystem: options?.isSystem || false,
                reason: options?.reason,
                notes: options?.notes,
            } as CaseStatusHistoryCreationAttributes,
            { transaction: options?.transaction }
        );
    }

    async findByCase(caseId: string): Promise<CaseStatusHistory[]> {
        return CaseStatusHistory.findAll({
            where: { caseId },
            order: [['createdAt', 'DESC']],
            include: [
                { model: User, as: 'changedByUser', attributes: ['id', 'firstName', 'lastName'] },
            ],
        });
    }

    async findLatestByCase(caseId: string): Promise<CaseStatusHistory | null> {
        return CaseStatusHistory.findOne({
            where: { caseId },
            order: [['createdAt', 'DESC']],
        });
    }

    async countTransitionsByCase(caseId: string): Promise<number> {
        return CaseStatusHistory.count({ where: { caseId } });
    }
}

export const caseStatusHistoryRepository = new CaseStatusHistoryRepository();
