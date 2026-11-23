import { BaseRepository, BaseRepositoryOptions } from './BaseRepository';
import {
    EscalationHistory,
    EscalationHistoryAttributes,
    EscalationHistoryCreationAttributes,
    EscalationType,
    EscalationTrigger,
    User,
} from '../models';

export class EscalationHistoryRepository extends BaseRepository<
    EscalationHistory,
    EscalationHistoryAttributes,
    EscalationHistoryCreationAttributes
> {
    constructor() {
        super(EscalationHistory);
    }

    async createEntry(
        caseId: string,
        escalationType: EscalationType,
        trigger: EscalationTrigger,
        fromUserId: string | null,
        toUserId: string,
        options?: {
            reasonCode?: string;
            reasonText?: string;
            guidance?: string;
            transaction?: BaseRepositoryOptions['transaction'];
        }
    ): Promise<EscalationHistory> {
        return this.create(
            {
                caseId,
                escalationType,
                trigger,
                fromUserId,
                toUserId,
                reasonCode: options?.reasonCode,
                reasonText: options?.reasonText,
                guidance: options?.guidance,
            } as EscalationHistoryCreationAttributes,
            { transaction: options?.transaction }
        );
    }

    async findByCase(caseId: string): Promise<EscalationHistory[]> {
        return EscalationHistory.findAll({
            where: { caseId },
            order: [['createdAt', 'DESC']],
            include: [
                {
                    model: User,
                    as: 'fromUser',
                    attributes: ['id', 'firstName', 'lastName', 'role'],
                },
                { model: User, as: 'toUser', attributes: ['id', 'firstName', 'lastName', 'role'] },
            ],
        });
    }

    async findLatestByCase(caseId: string): Promise<EscalationHistory | null> {
        return EscalationHistory.findOne({
            where: { caseId },
            order: [['createdAt', 'DESC']],
            include: [
                {
                    model: User,
                    as: 'fromUser',
                    attributes: ['id', 'firstName', 'lastName', 'role'],
                },
                { model: User, as: 'toUser', attributes: ['id', 'firstName', 'lastName', 'role'] },
            ],
        });
    }

    async markAcknowledged(historyId: string, options?: BaseRepositoryOptions): Promise<void> {
        await this.update(historyId, { acknowledgedAt: new Date() } as never, options);
    }

    async findUnacknowledgedByUser(userId: string): Promise<EscalationHistory[]> {
        return EscalationHistory.findAll({
            where: {
                toUserId: userId,
                acknowledgedAt: null,
            },
            order: [['createdAt', 'DESC']],
        });
    }

    async countByTrigger(trigger: EscalationTrigger): Promise<number> {
        return EscalationHistory.count({ where: { trigger } });
    }
}

export const escalationHistoryRepository = new EscalationHistoryRepository();
