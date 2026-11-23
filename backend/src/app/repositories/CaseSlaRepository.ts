import { Op } from 'sequelize';
import { BaseRepository, BaseRepositoryOptions } from './BaseRepository';
import {
    CaseSlaRecord,
    CaseSlaRecordAttributes,
    CaseSlaRecordCreationAttributes,
    SlaType,
    SlaStatus,
    SlaState,
    SlaPauseHistory,
    Case,
} from '../models';

export class CaseSlaRepository extends BaseRepository<
    CaseSlaRecord,
    CaseSlaRecordAttributes,
    CaseSlaRecordCreationAttributes
> {
    constructor() {
        super(CaseSlaRecord);
    }

    async findByCaseId(caseId: string, options?: BaseRepositoryOptions): Promise<CaseSlaRecord[]> {
        return this.findMany({ caseId } as never, options);
    }

    async findByCaseAndType(
        caseId: string,
        slaType: SlaType,
        options?: BaseRepositoryOptions
    ): Promise<CaseSlaRecord | null> {
        return this.findOne({ caseId, slaType } as never, options);
    }

    async markCompleted(
        caseId: string,
        slaType: SlaType,
        options?: BaseRepositoryOptions
    ): Promise<void> {
        const record = await this.findByCaseAndType(caseId, slaType, options);
        if (!record) return;

        await record.update(
            {
                status: SlaStatus.MET,
                completedTime: new Date(),
            },
            { transaction: options?.transaction }
        );
    }

    async markBreached(
        caseId: string,
        slaType: SlaType,
        options?: BaseRepositoryOptions
    ): Promise<void> {
        const record = await this.findByCaseAndType(caseId, slaType, options);
        if (!record) return;

        await record.update(
            {
                status: SlaStatus.BREACHED,
                breachTime: new Date(),
                state: SlaState.RED,
            },
            { transaction: options?.transaction }
        );
    }

    async updateState(
        caseId: string,
        slaType: SlaType,
        state: SlaState,
        options?: BaseRepositoryOptions
    ): Promise<void> {
        const record = await this.findByCaseAndType(caseId, slaType, options);
        if (!record) return;

        await record.update({ state }, { transaction: options?.transaction });
    }

    async pause(
        caseId: string,
        reason: string,
        pausedBy: string,
        excludeTypes?: SlaType[],
        options?: BaseRepositoryOptions
    ): Promise<void> {
        const records = await this.findByCaseId(caseId, options);

        for (const record of records) {
            if (excludeTypes?.includes(record.slaType)) continue;
            if (record.status !== SlaStatus.PENDING || record.isPaused) continue;

            await record.update({ isPaused: true }, { transaction: options?.transaction });

            await SlaPauseHistory.create(
                {
                    caseSlaId: record.id,
                    reason,
                    pauseStart: new Date(),
                    pausedBy,
                },
                { transaction: options?.transaction }
            );
        }
    }

    async resume(
        caseId: string,
        resumedBy: string,
        options?: BaseRepositoryOptions
    ): Promise<void> {
        const records = await this.findByCaseId(caseId, options);

        for (const record of records) {
            if (!record.isPaused) continue;

            const activePause = await SlaPauseHistory.findOne({
                where: { caseSlaId: record.id, pauseEnd: null },
                transaction: options?.transaction,
            });

            if (activePause) {
                const pausedMinutes = Math.floor(
                    (Date.now() - activePause.pauseStart.getTime()) / 60000
                );

                await activePause.update(
                    {
                        pauseEnd: new Date(),
                        pausedMinutes,
                        resumedBy,
                    },
                    { transaction: options?.transaction }
                );

                const newAdjustedDueTime = new Date(
                    record.adjustedDueTime.getTime() + pausedMinutes * 60000
                );

                await record.update(
                    {
                        isPaused: false,
                        totalPausedMinutes: record.totalPausedMinutes + pausedMinutes,
                        adjustedDueTime: newAdjustedDueTime,
                    },
                    { transaction: options?.transaction }
                );
            }
        }
    }

    async findPending(options?: BaseRepositoryOptions): Promise<CaseSlaRecord[]> {
        return this.findMany({ status: SlaStatus.PENDING } as never, options);
    }

    async findAtRisk(thresholdPercent: number): Promise<CaseSlaRecord[]> {
        const now = new Date();

        return CaseSlaRecord.findAll({
            where: {
                status: SlaStatus.PENDING,
                isPaused: false,
            },
            include: [
                {
                    model: Case,
                    as: 'case',
                    attributes: ['id', 'caseNumber'],
                },
            ],
        }).then((records) =>
            records.filter((record) => {
                const totalTime = record.slaMinutes * 60000;
                const elapsed = now.getTime() - record.startTime.getTime();
                const percentUsed = (elapsed / totalTime) * 100;
                return percentUsed >= thresholdPercent && percentUsed < 100;
            })
        );
    }

    async findBreached(options?: BaseRepositoryOptions): Promise<CaseSlaRecord[]> {
        return this.findMany({ status: SlaStatus.BREACHED } as never, options);
    }

    async findDueBefore(dueTime: Date): Promise<CaseSlaRecord[]> {
        return CaseSlaRecord.findAll({
            where: {
                status: SlaStatus.PENDING,
                isPaused: false,
                adjustedDueTime: { [Op.lte]: dueTime },
            },
        });
    }

    async findWithPauseHistory(caseSlaId: string): Promise<CaseSlaRecord | null> {
        return CaseSlaRecord.findByPk(caseSlaId, {
            include: [
                {
                    model: SlaPauseHistory,
                    as: 'pauseHistory',
                    order: [['pauseStart', 'DESC']],
                },
            ],
        });
    }
}

export const caseSlaRepository = new CaseSlaRepository();
