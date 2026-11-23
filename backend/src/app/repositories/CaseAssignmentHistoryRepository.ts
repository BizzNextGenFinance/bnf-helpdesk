import { BaseRepository, BaseRepositoryOptions } from './BaseRepository';
import {
    CaseAssignmentHistory,
    CaseAssignmentHistoryAttributes,
    CaseAssignmentHistoryCreationAttributes,
    AssignmentType,
    User,
    Queue,
} from '../models';

export class CaseAssignmentHistoryRepository extends BaseRepository<
    CaseAssignmentHistory,
    CaseAssignmentHistoryAttributes,
    CaseAssignmentHistoryCreationAttributes
> {
    constructor() {
        super(CaseAssignmentHistory);
    }

    async createEntry(
        caseId: string,
        assignmentType: AssignmentType,
        options: {
            fromQueueId?: string;
            toQueueId?: string;
            fromUserId?: string;
            toUserId?: string;
            reason?: string;
            assignedBy?: string;
            isSystem?: boolean;
            transaction?: BaseRepositoryOptions['transaction'];
        }
    ): Promise<CaseAssignmentHistory> {
        return this.create(
            {
                caseId,
                assignmentType,
                fromQueueId: options.fromQueueId,
                toQueueId: options.toQueueId,
                fromUserId: options.fromUserId,
                toUserId: options.toUserId,
                reason: options.reason,
                assignedBy: options.assignedBy,
                isSystem: options.isSystem || false,
            } as CaseAssignmentHistoryCreationAttributes,
            { transaction: options.transaction }
        );
    }

    async findByCase(caseId: string): Promise<CaseAssignmentHistory[]> {
        return CaseAssignmentHistory.findAll({
            where: { caseId },
            order: [['createdAt', 'DESC']],
            include: [
                { model: Queue, as: 'fromQueue', attributes: ['id', 'code', 'name'] },
                { model: Queue, as: 'toQueue', attributes: ['id', 'code', 'name'] },
                { model: User, as: 'fromUser', attributes: ['id', 'firstName', 'lastName'] },
                { model: User, as: 'toUser', attributes: ['id', 'firstName', 'lastName'] },
                { model: User, as: 'assignedByUser', attributes: ['id', 'firstName', 'lastName'] },
            ],
        });
    }

    async findByUser(userId: string): Promise<CaseAssignmentHistory[]> {
        return CaseAssignmentHistory.findAll({
            where: { toUserId: userId },
            order: [['createdAt', 'DESC']],
        });
    }

    async findLatestByCase(caseId: string): Promise<CaseAssignmentHistory | null> {
        return CaseAssignmentHistory.findOne({
            where: { caseId },
            order: [['createdAt', 'DESC']],
        });
    }
}

export const caseAssignmentHistoryRepository = new CaseAssignmentHistoryRepository();
