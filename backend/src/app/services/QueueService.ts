import { Queue, User, Category, UserRole, CaseStatus, SettingDataType } from '../models';
import {
    queueRepository,
    queueMemberRepository,
    categoryRepository,
    userRepository,
    caseRepository,
    systemSettingRepository,
    PaginatedResult,
    PaginationParams,
    BaseRepositoryOptions,
} from '../repositories';
import { NotFound, Conflict, BusinessError } from '../common/error';
import logger from '../common/logger';

const DEFAULT_QUEUE_SETTING_KEY = 'DEFAULT_QUEUE_ID';

export interface CreateQueueDto {
    code: string;
    name: string;
    description?: string;
    isGroQueue?: boolean;
}

export interface UpdateQueueDto {
    name?: string;
    description?: string;
}

export interface QueueFilterDto {
    isActive?: boolean;
    isGroQueue?: boolean;
    search?: string;
}

export interface QueueResponse {
    id: string;
    code: string;
    name: string;
    description: string | null;
    isGroQueue: boolean;
    isDefault: boolean;
    isActive: boolean;
    memberCount?: number;
    createdAt: Date;
    updatedAt: Date;
}

export interface QueueStats {
    queueId: string;
    openCases: number;
    pendingCases: number;
    avgResolutionHours: number | null;
    casesToday: number;
}

export interface QueueDetailResponse {
    id: string;
    code: string;
    name: string;
    description: string | null;
    isGroQueue: boolean;
    isActive: boolean;
    categories: Array<{ id: string; name: string; code: string }>;
    members: Array<{ id: string; name: string; email: string; role: string }>;
    stats: { openCases: number; inProgressCases: number };
    createdAt: Date;
}

class QueueService {
    private async getDefaultQueueId(): Promise<string | null> {
        const setting = await systemSettingRepository.findByKey(DEFAULT_QUEUE_SETTING_KEY);
        return setting?.value || null;
    }

    private async setDefaultQueueId(
        queueId: string,
        options?: BaseRepositoryOptions
    ): Promise<void> {
        const existingSetting = await systemSettingRepository.findByKey(DEFAULT_QUEUE_SETTING_KEY);
        if (existingSetting) {
            await systemSettingRepository.update(existingSetting.id, { value: queueId }, options);
        } else {
            await systemSettingRepository.create(
                {
                    key: DEFAULT_QUEUE_SETTING_KEY,
                    value: queueId,
                    description: 'Default queue ID for unrouted cases',
                    dataType: SettingDataType.STRING,
                    isEditable: true,
                },
                options
            );
        }
    }

    async createQueue(dto: CreateQueueDto, createdBy: string): Promise<QueueResponse> {
        const existingByCode = await queueRepository.findByCode(dto.code.toUpperCase());
        if (existingByCode) {
            throw new Conflict('Queue code already exists', 'AE-QUEUE002');
        }

        if (dto.isGroQueue) {
            const existingGroQueue = await queueRepository.findGroQueue();
            if (existingGroQueue) {
                throw new Conflict('GRO queue already exists', 'AE-QUEUE006');
            }
        }

        const queue = await queueRepository.create({
            code: dto.code.toUpperCase(),
            name: dto.name,
            description: dto.description || null,
            isGroQueue: dto.isGroQueue || false,
        });

        logger.info({ queueId: queue.id, createdBy }, 'Queue created');

        return this.toQueueResponse(queue);
    }

    async updateQueue(
        queueId: string,
        dto: UpdateQueueDto,
        updatedBy: string
    ): Promise<QueueResponse> {
        const queue = await queueRepository.findById(queueId);
        if (!queue) {
            throw new NotFound('Queue not found', 'AE-QUEUE001');
        }

        await queueRepository.update(queueId, {
            ...(dto.name && { name: dto.name }),
            ...(dto.description !== undefined && { description: dto.description || null }),
        });

        const updatedQueue = await queueRepository.findById(queueId);
        logger.info({ queueId, updatedBy }, 'Queue updated');

        return this.toQueueResponse(updatedQueue!);
    }

    async getQueueById(queueId: string): Promise<QueueResponse> {
        const queue = await queueRepository.findById(queueId);
        if (!queue) {
            throw new NotFound('Queue not found', 'AE-QUEUE001');
        }

        return this.toQueueResponse(queue);
    }

    async getQueueByCode(code: string): Promise<QueueResponse> {
        const queue = await queueRepository.findByCode(code.toUpperCase());
        if (!queue) {
            throw new NotFound('Queue not found', 'AE-QUEUE001');
        }

        return this.toQueueResponse(queue);
    }

    async listQueues(
        filters: QueueFilterDto,
        pagination: PaginationParams
    ): Promise<PaginatedResult<QueueResponse>> {
        const result = await queueRepository.findWithFilters(filters, pagination);

        const data = await Promise.all(result.data.map((q) => this.toQueueResponse(q)));

        return {
            data,
            pagination: result.pagination,
        };
    }

    async activateQueue(queueId: string, activatedBy: string): Promise<void> {
        const queue = await queueRepository.findById(queueId);
        if (!queue) {
            throw new NotFound('Queue not found', 'AE-QUEUE001');
        }

        await queueRepository.update(queueId, { isActive: true });
        logger.info({ queueId, activatedBy }, 'Queue activated');
    }

    async deactivateQueue(queueId: string, deactivatedBy: string): Promise<void> {
        const queue = await queueRepository.findById(queueId);
        if (!queue) {
            throw new NotFound('Queue not found', 'AE-QUEUE001');
        }

        if (queue.isGroQueue) {
            throw new BusinessError('Cannot deactivate GRO queue', 'AE-QUEUE004');
        }

        const members = await queueMemberRepository.findMembersByQueue(queueId);
        if (members.length > 0) {
            throw new BusinessError('Cannot deactivate queue with assigned agents', 'AE-QUEUE007');
        }

        await queueRepository.update(queueId, { isActive: false });
        logger.info({ queueId, deactivatedBy }, 'Queue deactivated');
    }

    async deleteQueue(queueId: string, deletedBy: string): Promise<void> {
        const queue = await queueRepository.findById(queueId);
        if (!queue) {
            throw new NotFound('Queue not found', 'AE-QUEUE001');
        }

        if (queue.isGroQueue) {
            throw new BusinessError('Cannot delete GRO queue', 'AE-QUEUE004');
        }

        const hasActiveCases = await this.hasActiveCases(queueId);
        if (hasActiveCases) {
            throw new BusinessError('Cannot delete queue with active cases', 'AE-QUEUE003');
        }

        await queueRepository.delete(queueId);
        logger.info({ queueId, deletedBy }, 'Queue deleted (soft)');
    }

    async getQueueMembers(queueId: string): Promise<User[]> {
        const queue = await queueRepository.findById(queueId);
        if (!queue) {
            throw new NotFound('Queue not found', 'AE-QUEUE001');
        }

        return queueMemberRepository.findMembersByQueue(queueId);
    }

    async getQueueStats(queueId: string): Promise<QueueStats> {
        const queue = await queueRepository.findById(queueId);
        if (!queue) {
            throw new NotFound('Queue not found', 'AE-QUEUE001');
        }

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

        const pendingStatuses = [
            CaseStatus.AWAIT_CUSTOMER,
            CaseStatus.AWAIT_INTERNAL,
            CaseStatus.AWAIT_EXTERNAL,
            CaseStatus.PENDING_APPROVAL,
        ];

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const [openCases, pendingCases, casesToday] = await Promise.all([
            caseRepository.countByQueue(queueId, openStatuses),
            caseRepository.countByQueue(queueId, pendingStatuses),
            caseRepository.countByQueueSince(queueId, today),
        ]);

        return {
            queueId,
            openCases,
            pendingCases,
            avgResolutionHours: null,
            casesToday,
        };
    }

    async setDefaultQueue(queueId: string, setBy: string): Promise<void> {
        const queue = await queueRepository.findById(queueId);
        if (!queue) {
            throw new NotFound('Queue not found', 'AE-QUEUE001');
        }

        await this.setDefaultQueueId(queueId);
        logger.info({ queueId, setBy }, 'Default queue set');
    }

    async getDefaultQueue(): Promise<QueueResponse | null> {
        const defaultQueueId = await this.getDefaultQueueId();
        if (!defaultQueueId) {
            return null;
        }

        const queue = await queueRepository.findById(defaultQueueId);
        if (!queue) {
            return null;
        }

        return this.toQueueResponse(queue);
    }

    async getQueueDetailsAsync(queueId: string): Promise<QueueDetailResponse> {
        const queue = await queueRepository.findByIdWithDetails(queueId);
        if (!queue) {
            throw new NotFound('Queue not found', 'AE-QUEUE001');
        }

        const stats = await queueRepository.getQueueStats(queueId);
        const categories = (queue.get('categories') as Category[]) || [];
        const members = (queue.get('members') as User[]) || [];

        return {
            id: queue.id,
            code: queue.code,
            name: queue.name,
            description: queue.description,
            isGroQueue: queue.isGroQueue,
            isActive: queue.isActive,
            categories: categories.map((c) => ({ id: c.id, name: c.name, code: c.code })),
            members: members.map((m) => ({
                id: m.id,
                name: `${m.firstName} ${m.lastName}`,
                email: m.email,
                role: m.role,
            })),
            stats: {
                openCases: stats.totalCount,
                inProgressCases: stats.inProgressCount,
            },
            createdAt: queue.createdAt,
        };
    }

    async getQueueCategoriesAsync(queueId: string): Promise<Array<{ id: string; name: string; code: string }>> {
        const queue = await queueRepository.findById(queueId);
        if (!queue) {
            throw new NotFound('Queue not found', 'AE-QUEUE001');
        }

        const categories = await queueRepository.findCategories(queueId);
        return categories.map((c) => ({ id: c.id, name: c.name, code: c.code }));
    }

    async assignCategoryAsync(queueId: string, categoryId: string): Promise<void> {
        const queue = await queueRepository.findById(queueId);
        if (!queue) {
            throw new NotFound('Queue not found', 'AE-QUEUE001');
        }

        const category = await categoryRepository.findById(categoryId);
        if (!category) {
            throw new NotFound('Category not found', 'AE-CAT001');
        }

        const existing = await queueRepository.findCategories(queueId);
        if (existing.some((c) => c.id === categoryId)) {
            throw new Conflict('Category already assigned to this queue', 'AE-QUEUE011');
        }

        await queueRepository.addCategory(queueId, categoryId);
        logger.info({ queueId, categoryId }, 'Category assigned to queue');
    }

    async removeCategoryAsync(queueId: string, categoryId: string): Promise<void> {
        const queue = await queueRepository.findById(queueId);
        if (!queue) {
            throw new NotFound('Queue not found', 'AE-QUEUE001');
        }

        await queueRepository.removeCategory(queueId, categoryId);
        logger.info({ queueId, categoryId }, 'Category removed from queue');
    }

    async addMemberAsync(queueId: string, userId: string, addedBy: string): Promise<void> {
        const queue = await queueRepository.findById(queueId);
        if (!queue) {
            throw new NotFound('Queue not found', 'AE-QUEUE001');
        }

        const user = await userRepository.findById(userId);
        if (!user) {
            throw new NotFound('User not found', 'AE-USER001');
        }

        if (user.role !== UserRole.AGENT && user.role !== UserRole.SUPERVISOR) {
            throw new BusinessError(
                'Only agents and supervisors can be added to queues',
                'AE-QUEUE008'
            );
        }

        const isMember = await queueMemberRepository.isMember(queueId, userId);
        if (isMember) {
            throw new Conflict('User is already a member of this queue', 'AE-QUEUE009');
        }

        await queueRepository.addMember(queueId, userId, addedBy);
        logger.info({ queueId, userId, addedBy }, 'Member added to queue');
    }

    async removeMemberAsync(queueId: string, userId: string): Promise<void> {
        const queue = await queueRepository.findById(queueId);
        if (!queue) {
            throw new NotFound('Queue not found', 'AE-QUEUE001');
        }

        const removed = await queueRepository.removeMember(queueId, userId);
        if (!removed) {
            throw new NotFound('Member not found in this queue', 'AE-QUEUE010');
        }

        logger.info({ queueId, userId }, 'Member removed from queue');
    }

    private async hasActiveCases(queueId: string): Promise<boolean> {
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

        const count = await caseRepository.countByQueue(queueId, openStatuses);
        return count > 0;
    }

    private async toQueueResponse(queue: Queue): Promise<QueueResponse> {
        const defaultQueueId = await this.getDefaultQueueId();
        const memberCount = await queueMemberRepository.count({ queueId: queue.id } as never);

        return {
            id: queue.id,
            code: queue.code,
            name: queue.name,
            description: queue.description,
            isGroQueue: queue.isGroQueue,
            isDefault: queue.id === defaultQueueId,
            isActive: queue.isActive,
            memberCount,
            createdAt: queue.createdAt,
            updatedAt: queue.updatedAt,
        };
    }
}

export const queueService = new QueueService();
