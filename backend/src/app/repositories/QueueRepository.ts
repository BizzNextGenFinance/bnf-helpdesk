import {
    BaseRepository,
    BaseRepositoryOptions,
    PaginationParams,
    PaginatedResult,
} from './BaseRepository';
import {
    Queue,
    QueueAttributes,
    QueueCreationAttributes,
    QueueMember,
    QueueCategory,
    Category,
    Case,
    User,
    CaseStatus,
} from '../models';
import { Op } from 'sequelize';

export interface QueueFilterDto {
    isActive?: boolean;
    isGroQueue?: boolean;
    search?: string;
}

export interface QueueStats {
    unassignedCount: number;
    inProgressCount: number;
    breachedCount: number;
    totalCount: number;
}

export class QueueRepository extends BaseRepository<
    Queue,
    QueueAttributes,
    QueueCreationAttributes
> {
    constructor() {
        super(Queue);
    }

    async findByCode(code: string, options?: BaseRepositoryOptions): Promise<Queue | null> {
        return this.findOne({ code } as never, options);
    }

    async findActive(options?: BaseRepositoryOptions): Promise<Queue[]> {
        return this.findMany({ isActive: true } as never, options);
    }

    async findGroQueue(options?: BaseRepositoryOptions): Promise<Queue | null> {
        return this.findOne({ isGroQueue: true, isActive: true } as never, options);
    }

    async findWithFilters(
        filters: QueueFilterDto,
        pagination: PaginationParams
    ): Promise<PaginatedResult<Queue>> {
        const where: Record<string, unknown> = {};

        if (filters.isActive !== undefined) {
            where.isActive = filters.isActive;
        }

        if (filters.isGroQueue !== undefined) {
            where.isGroQueue = filters.isGroQueue;
        }

        if (filters.search) {
            where[Op.or as unknown as string] = [
                { name: { [Op.iLike]: `%${filters.search}%` } },
                { code: { [Op.iLike]: `%${filters.search}%` } },
            ];
        }

        return this.paginate({ where, order: [['name', 'ASC']] }, pagination);
    }

    async getQueueStats(queueId: string): Promise<QueueStats> {
        const openStatuses = [
            CaseStatus.NEW,
            CaseStatus.ACKNOWLEDGED,
            CaseStatus.ASSIGNED,
            CaseStatus.IN_PROGRESS,
            CaseStatus.AWAIT_CUSTOMER,
            CaseStatus.AWAIT_INTERNAL,
            CaseStatus.AWAIT_EXTERNAL,
            CaseStatus.PENDING_APPROVAL,
            CaseStatus.ESCALATED,
            CaseStatus.REOPENED,
        ];

        const [total, unassigned, inProgress] = await Promise.all([
            Case.count({
                where: {
                    assignedQueueId: queueId,
                    status: { [Op.in]: openStatuses },
                },
            }),
            Case.count({
                where: {
                    assignedQueueId: queueId,
                    assignedTo: null,
                    status: {
                        [Op.in]: [CaseStatus.NEW, CaseStatus.ACKNOWLEDGED, CaseStatus.ASSIGNED],
                    },
                },
            }),
            Case.count({
                where: {
                    assignedQueueId: queueId,
                    status: CaseStatus.IN_PROGRESS,
                },
            }),
        ]);

        return {
            unassignedCount: unassigned,
            inProgressCount: inProgress,
            breachedCount: 0,
            totalCount: total,
        };
    }

    async getAllQueuesWithStats(): Promise<Array<Queue & { stats: QueueStats }>> {
        const queues = await this.findActive();
        const result: Array<Queue & { stats: QueueStats }> = [];

        for (const queue of queues) {
            const stats = await this.getQueueStats(queue.id);
            result.push(Object.assign(queue, { stats }));
        }

        return result;
    }

    async getMembers(queueId: string): Promise<User[]> {
        const queue = await Queue.findByPk(queueId, {
            include: [{ model: User, as: 'members', through: { attributes: [] } }],
        });
        return (queue?.get('members') as User[]) || [];
    }

    async findByIdWithDetails(id: string): Promise<Queue | null> {
        return Queue.findByPk(id, {
            include: [
                {
                    model: Category,
                    as: 'categories',
                    through: { attributes: [] },
                    attributes: ['id', 'name', 'code'],
                },
                {
                    model: User,
                    as: 'members',
                    through: { attributes: [] },
                    attributes: ['id', 'firstName', 'lastName', 'email', 'role'],
                },
            ],
        });
    }

    async findCategories(queueId: string): Promise<Category[]> {
        const queue = await Queue.findByPk(queueId, {
            include: [{ model: Category, as: 'categories', through: { attributes: [] } }],
        });
        return (queue?.get('categories') as Category[]) || [];
    }

    async addCategory(queueId: string, categoryId: string): Promise<void> {
        await QueueCategory.create({ queueId, categoryId });
    }

    async removeCategory(queueId: string, categoryId: string): Promise<void> {
        await QueueCategory.destroy({ where: { queueId, categoryId } });
    }

    async addMember(queueId: string, userId: string, addedBy: string): Promise<void> {
        await QueueMember.create({ queueId, userId, addedBy });
    }

    async removeMember(queueId: string, userId: string): Promise<boolean> {
        const count = await QueueMember.destroy({ where: { queueId, userId } });
        return count > 0;
    }
}

export const queueRepository = new QueueRepository();
