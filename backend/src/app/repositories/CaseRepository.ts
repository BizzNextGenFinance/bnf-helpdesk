import { Op } from 'sequelize';
import {
    BaseRepository,
    PaginationParams,
    PaginatedResult,
    BaseRepositoryOptions,
} from './BaseRepository';
import {
    Case,
    CaseAttributes,
    CaseCreationAttributes,
    CaseStatus,
    CasePriority,
    Category,
    Queue,
    User,
    CaseNumberCounter,
} from '../models';
import { sequelize } from '../connections/database';

export interface CaseFilterDto {
    status?: CaseStatus[];
    priority?: CasePriority[];
    categoryId?: string;
    assignedTo?: string;
    queueId?: string;
    isEscalated?: boolean;
    isSensitive?: boolean;
    search?: string;
    fromDate?: Date;
    toDate?: Date;
    // For GRO: include unassigned escalated cases in this queue
    orUnassignedEscalatedInQueue?: string;
    // Filter for cases with no assigned agent
    unassignedOnly?: boolean;
}

export class CaseRepository extends BaseRepository<Case, CaseAttributes, CaseCreationAttributes> {
    constructor() {
        super(Case);
    }

    async findByCaseNumber(
        caseNumber: string,
        options?: BaseRepositoryOptions
    ): Promise<Case | null> {
        return this.findOne({ caseNumber } as never, options);
    }

    async findByCustomerId(customerId: string, options?: BaseRepositoryOptions): Promise<Case[]> {
        return this.findMany({ customerId } as never, options);
    }

    async findByCustomerMobile(mobile: string, options?: BaseRepositoryOptions): Promise<Case[]> {
        return this.findMany({ customerMobile: mobile } as never, options);
    }

    async findWithFilters(
        filters: CaseFilterDto,
        pagination: PaginationParams
    ): Promise<PaginatedResult<Case>> {
        const where: Record<string, unknown> = {};

        if (filters.status && filters.status.length > 0) {
            where.status = { [Op.in]: filters.status };
        }

        if (filters.priority && filters.priority.length > 0) {
            where.priority = { [Op.in]: filters.priority };
        }

        if (filters.categoryId) {
            where.categoryId = filters.categoryId;
        }

        // Handle unassignedOnly filter - cases with no assigned agent
        if (filters.unassignedOnly) {
            where.assignedTo = null;
        }
        // Handle GRO "my cases" - assigned to them OR unassigned escalated in GRO queue
        else if (filters.assignedTo && filters.orUnassignedEscalatedInQueue) {
            where[Op.or as unknown as string] = [
                { assignedTo: filters.assignedTo },
                {
                    isEscalated: true,
                    assignedQueueId: filters.orUnassignedEscalatedInQueue,
                    assignedTo: null,
                },
            ];
        } else if (filters.assignedTo) {
            where.assignedTo = filters.assignedTo;
        }

        if (filters.queueId) {
            where.assignedQueueId = filters.queueId;
        }

        if (filters.isEscalated !== undefined) {
            where.isEscalated = filters.isEscalated;
        }

        if (filters.isSensitive !== undefined) {
            where.isSensitive = filters.isSensitive;
        }

        if (filters.fromDate || filters.toDate) {
            where.createdAt = {};
            if (filters.fromDate) {
                (where.createdAt as Record<string, Date>)[Op.gte as unknown as string] =
                    filters.fromDate;
            }
            if (filters.toDate) {
                (where.createdAt as Record<string, Date>)[Op.lte as unknown as string] =
                    filters.toDate;
            }
        }

        if (filters.search) {
            where[Op.or as unknown as string] = [
                { caseNumber: { [Op.iLike]: `%${filters.search}%` } },
                { customerName: { [Op.iLike]: `%${filters.search}%` } },
                { customerMobile: { [Op.iLike]: `%${filters.search}%` } },
                { customerId: { [Op.iLike]: `%${filters.search}%` } },
            ];
        }

        // Default sort to newest first if no sort specified
        const paginationWithDefaults = {
            ...pagination,
            sortBy: pagination.sortBy || 'createdAt',
            sortOrder: pagination.sortOrder || 'desc',
        };

        return this.paginate(
            {
                where,
                include: [
                    { model: Category, as: 'category', attributes: ['id', 'code', 'name'] },
                    { model: Queue, as: 'assignedQueue', attributes: ['id', 'code', 'name'] },
                    { model: User, as: 'assignee', attributes: ['id', 'firstName', 'lastName'] },
                ],
            },
            paginationWithDefaults
        );
    }

    async findByQueue(queueId: string, options?: { unassignedOnly?: boolean }): Promise<Case[]> {
        const where: Record<string, unknown> = { assignedQueueId: queueId };

        if (options?.unassignedOnly) {
            where.assignedTo = null;
        }

        return Case.findAll({ where });
    }

    async findUnassignedByQueue(
        queueId: string,
        pagination: PaginationParams
    ): Promise<PaginatedResult<Case>> {
        return this.paginate(
            {
                where: {
                    assignedQueueId: queueId,
                    assignedTo: null,
                    status: {
                        [Op.in]: [CaseStatus.NEW, CaseStatus.ACKNOWLEDGED, CaseStatus.ASSIGNED],
                    },
                },
            },
            pagination
        );
    }

    async findByAssignedUser(userId: string, statuses?: CaseStatus[]): Promise<Case[]> {
        const where: Record<string, unknown> = { assignedTo: userId };

        if (statuses && statuses.length > 0) {
            where.status = { [Op.in]: statuses };
        }

        return Case.findAll({ where });
    }

    async countByAssignedUser(userId: string, statuses?: CaseStatus[]): Promise<number> {
        const where: Record<string, unknown> = { assignedTo: userId };

        if (statuses && statuses.length > 0) {
            where.status = { [Op.in]: statuses };
        }

        return Case.count({ where });
    }

    async findByStatus(statuses: CaseStatus[]): Promise<Case[]> {
        return Case.findAll({
            where: { status: { [Op.in]: statuses } },
        });
    }

    async findEscalated(): Promise<Case[]> {
        return this.findMany({ isEscalated: true } as never);
    }

    async findSensitive(): Promise<Case[]> {
        return this.findMany({ isSensitive: true } as never);
    }

    async countByStatus(): Promise<Record<CaseStatus, number>> {
        const counts = (await Case.findAll({
            attributes: ['status', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
            group: ['status'],
            raw: true,
        })) as unknown as Array<{ status: CaseStatus; count: string }>;

        const result: Record<string, number> = {};
        for (const status of Object.values(CaseStatus)) {
            result[status] = 0;
        }

        for (const row of counts) {
            result[row.status] = parseInt(row.count, 10);
        }

        return result as Record<CaseStatus, number>;
    }

    async countByPriority(): Promise<Record<CasePriority, number>> {
        const counts = (await Case.findAll({
            attributes: ['priority', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
            group: ['priority'],
            raw: true,
        })) as unknown as Array<{ priority: CasePriority; count: string }>;

        const result: Record<string, number> = {};
        for (const priority of Object.values(CasePriority)) {
            result[priority] = 0;
        }

        for (const row of counts) {
            result[row.priority] = parseInt(row.count, 10);
        }

        return result as Record<CasePriority, number>;
    }

    async countByCategory(categoryId: string, excludeStatuses?: CaseStatus[]): Promise<number> {
        const where: Record<string, unknown> = { categoryId };

        if (excludeStatuses && excludeStatuses.length > 0) {
            where.status = { [Op.notIn]: excludeStatuses };
        }

        return Case.count({ where });
    }

    async countByQueue(queueId: string, statuses?: CaseStatus[]): Promise<number> {
        const where: Record<string, unknown> = { assignedQueueId: queueId };

        if (statuses && statuses.length > 0) {
            where.status = { [Op.in]: statuses };
        }

        return Case.count({ where });
    }

    async countByQueueSince(queueId: string, since: Date): Promise<number> {
        return Case.count({
            where: {
                assignedQueueId: queueId,
                createdAt: { [Op.gte]: since },
            },
        });
    }

    async generateCaseNumber(options?: BaseRepositoryOptions): Promise<string> {
        const year = new Date().getFullYear();

        const [counter] = await CaseNumberCounter.findOrCreate({
            where: { year },
            defaults: { year, lastNumber: 0 },
            transaction: options?.transaction,
        });

        const newNumber = counter.lastNumber + 1;
        await counter.update({ lastNumber: newNumber }, { transaction: options?.transaction });

        return `BNF-${year}-${String(newNumber).padStart(5, '0')}`;
    }

    async updateStatus(
        ids: string[],
        status: CaseStatus,
        options?: BaseRepositoryOptions
    ): Promise<void> {
        await Case.update(
            { status },
            {
                where: { id: { [Op.in]: ids } },
                transaction: options?.transaction,
            }
        );
    }

    async findWithDetails(caseId: string): Promise<Case | null> {
        return Case.findByPk(caseId, {
            include: [
                { model: Category, as: 'category' },
                { model: Queue, as: 'assignedQueue' },
                { model: User, as: 'assignee', attributes: { exclude: ['passwordHash'] } },
                { model: User, as: 'escalatedByUser', attributes: { exclude: ['passwordHash'] } },
                { model: User, as: 'resolvedByUser', attributes: { exclude: ['passwordHash'] } },
                { model: User, as: 'closedByUser', attributes: { exclude: ['passwordHash'] } },
                {
                    model: User,
                    as: 'resolutionSubmittedByUser',
                    attributes: { exclude: ['passwordHash'] },
                },
                { model: User, as: 'approvedByUser', attributes: { exclude: ['passwordHash'] } },
            ],
        });
    }
}

export const caseRepository = new CaseRepository();
