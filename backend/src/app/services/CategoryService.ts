import { sequelize } from '../connections/database';
import { Category, Queue, CaseStatus, User, UserStatus, UserRole } from '../models';
import {
    categoryRepository,
    queueRepository,
    caseRepository,
    categoryMemberRepository,
    userRepository,
    BaseRepositoryOptions,
} from '../repositories';
import { NotFound, Conflict, BusinessError } from '../common/error';
import { cacheService } from './CacheService';
import logger from '../common/logger';

const MAX_CATEGORY_DEPTH = 3;

export interface CreateCategoryDto {
    code: string;
    name: string;
    description?: string;
    parentId?: string;
    defaultQueueId?: string;
    isSensitive?: boolean;
    sortOrder?: number;
}

export interface UpdateCategoryDto {
    name?: string;
    description?: string;
    defaultQueueId?: string | null;
    isSensitive?: boolean;
    sortOrder?: number;
}

export interface CategoryFilterDto {
    isActive?: boolean;
    parentId?: string | null;
    isSensitive?: boolean;
    search?: string;
}

export interface CategoryResponse {
    id: string;
    code: string;
    name: string;
    description: string | null;
    level: number;
    parentId: string | null;
    parent?: CategoryResponse;
    children?: CategoryResponse[];
    defaultQueueId: string | null;
    defaultQueue?: QueueBasicResponse;
    isSensitive: boolean;
    isActive: boolean;
    sortOrder: number;
    createdAt: Date;
    updatedAt: Date;
}

export interface QueueBasicResponse {
    id: string;
    code: string;
    name: string;
}

export interface UserBasicResponse {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    role: string;
}

export interface CategoryMemberResponse {
    id: string;
    userId: string;
    user: UserBasicResponse;
    addedAt: Date;
    addedBy: { id: string; firstName: string; lastName: string } | null;
}

export interface CategoryTreeNode {
    id: string;
    code: string;
    name: string;
    level: number;
    isActive: boolean;
    children: CategoryTreeNode[];
}

class CategoryService {
    async createCategory(dto: CreateCategoryDto, createdBy: string): Promise<CategoryResponse> {
        const existingByCode = await categoryRepository.findByCode(dto.code.toUpperCase());
        if (existingByCode) {
            throw new Conflict('Category code already exists', 'AE-CAT002');
        }

        let parentLevel = 0;
        if (dto.parentId) {
            const parent = await categoryRepository.findById(dto.parentId);
            if (!parent) {
                throw new NotFound('Parent category not found', 'AE-CAT004');
            }

            if (!parent.isActive) {
                throw new BusinessError('Cannot create child for inactive parent', 'AE-CAT005');
            }

            parentLevel = await this.getCategoryLevel(parent.id);
            if (parentLevel >= MAX_CATEGORY_DEPTH) {
                throw new BusinessError('Max category depth exceeded', 'AE-CAT007');
            }
        }

        if (dto.defaultQueueId) {
            const queue = await queueRepository.findById(dto.defaultQueueId);
            if (!queue) {
                throw new NotFound('Queue not found for category link', 'AE-CAT008');
            }
        }

        const category = await categoryRepository.create({
            code: dto.code.toUpperCase(),
            name: dto.name,
            description: dto.description || null,
            parentId: dto.parentId || null,
            defaultQueueId: dto.defaultQueueId || null,
            isSensitive: dto.isSensitive || false,
            sortOrder: dto.sortOrder ?? 0,
        });

        logger.info({ categoryId: category.id, createdBy }, 'Category created');

        return this.toCategoryResponse(category);
    }

    async updateCategory(
        categoryId: string,
        dto: UpdateCategoryDto,
        updatedBy: string
    ): Promise<CategoryResponse> {
        const category = await categoryRepository.findById(categoryId);
        if (!category) {
            throw new NotFound('Category not found', 'AE-CAT001');
        }

        if (dto.defaultQueueId) {
            const queue = await queueRepository.findById(dto.defaultQueueId);
            if (!queue) {
                throw new NotFound('Queue not found for category link', 'AE-CAT008');
            }
        }

        await categoryRepository.update(categoryId, {
            ...(dto.name && { name: dto.name }),
            ...(dto.description !== undefined && { description: dto.description || null }),
            ...(dto.defaultQueueId !== undefined && { defaultQueueId: dto.defaultQueueId }),
            ...(dto.isSensitive !== undefined && { isSensitive: dto.isSensitive }),
            ...(dto.sortOrder !== undefined && { sortOrder: dto.sortOrder }),
        });

        const updatedCategory = await categoryRepository.findById(categoryId);
        logger.info({ categoryId, updatedBy }, 'Category updated');

        return this.toCategoryResponse(updatedCategory!);
    }

    async getCategoryById(categoryId: string): Promise<CategoryResponse> {
        const category = await categoryRepository.findById(categoryId);
        if (!category) {
            throw new NotFound('Category not found', 'AE-CAT001');
        }

        return this.toCategoryResponse(category);
    }

    async getCategoryByCode(code: string): Promise<CategoryResponse> {
        const category = await categoryRepository.findByCode(code.toUpperCase());
        if (!category) {
            throw new NotFound(`Category with code '${code}' not found`, 'AE-CAT001');
        }

        return this.toCategoryResponse(category);
    }

    async listCategories(filters: CategoryFilterDto): Promise<CategoryResponse[]> {
        const categories = await categoryRepository.findWithFilters(filters);

        return Promise.all(categories.map((c) => this.toCategoryResponse(c)));
    }

    async getCategoryTree(): Promise<CategoryTreeNode[]> {
        const allCategories = await categoryRepository.findActive();

        const categoryMap = new Map<string, CategoryTreeNode>();
        const roots: CategoryTreeNode[] = [];

        for (const cat of allCategories) {
            const level = await this.getCategoryLevel(cat.id);
            categoryMap.set(cat.id, {
                id: cat.id,
                code: cat.code,
                name: cat.name,
                level,
                isActive: cat.isActive,
                children: [],
            });
        }

        for (const cat of allCategories) {
            const node = categoryMap.get(cat.id)!;
            if (cat.parentId) {
                const parent = categoryMap.get(cat.parentId);
                if (parent) {
                    parent.children.push(node);
                }
            } else {
                roots.push(node);
            }
        }

        return roots;
    }

    async getCategoryPath(categoryId: string): Promise<CategoryResponse[]> {
        const category = await categoryRepository.findById(categoryId);
        if (!category) {
            throw new NotFound('Category not found', 'AE-CAT001');
        }

        const path: Category[] = [];
        let current: Category | null = category;

        while (current) {
            path.unshift(current);
            if (current.parentId) {
                current = await categoryRepository.findById(current.parentId);
            } else {
                current = null;
            }
        }

        return Promise.all(path.map((c) => this.toCategoryResponse(c)));
    }

    async activateCategory(categoryId: string, activatedBy: string): Promise<void> {
        const category = await categoryRepository.findById(categoryId);
        if (!category) {
            throw new NotFound('Category not found', 'AE-CAT001');
        }

        if (category.parentId) {
            const parent = await categoryRepository.findById(category.parentId);
            if (parent && !parent.isActive) {
                throw new BusinessError(
                    'Cannot activate category with inactive parent',
                    'AE-CAT005'
                );
            }
        }

        await categoryRepository.update(categoryId, { isActive: true });
        logger.info({ categoryId, activatedBy }, 'Category activated');
    }

    async deactivateCategory(categoryId: string, deactivatedBy: string): Promise<void> {
        const category = await categoryRepository.findById(categoryId);
        if (!category) {
            throw new NotFound('Category not found', 'AE-CAT001');
        }

        const transaction = await sequelize.transaction();
        try {
            await this.cascadeDeactivate(categoryId, { transaction });
            await transaction.commit();

            logger.info({ categoryId, deactivatedBy }, 'Category deactivated (with children)');
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async deleteCategory(categoryId: string, deletedBy: string): Promise<void> {
        const category = await categoryRepository.findById(categoryId);
        if (!category) {
            throw new NotFound('Category not found', 'AE-CAT001');
        }

        const hasActiveCases = await this.hasActiveCases(categoryId);
        if (hasActiveCases) {
            throw new BusinessError('Cannot delete category with cases', 'AE-CAT003');
        }

        const children = await categoryRepository.findByParentId(categoryId);
        if (children.length > 0) {
            throw new BusinessError('Cannot delete category with children', 'AE-CAT004');
        }

        await categoryRepository.delete(categoryId);
        logger.info({ categoryId, deletedBy }, 'Category deleted (soft)');
    }

    async linkCategoryToQueue(
        categoryId: string,
        queueId: string,
        linkedBy: string
    ): Promise<void> {
        const category = await categoryRepository.findById(categoryId);
        if (!category) {
            throw new NotFound('Category not found', 'AE-CAT001');
        }

        const queue = await queueRepository.findById(queueId);
        if (!queue) {
            throw new NotFound('Queue not found for category link', 'AE-CAT008');
        }

        await categoryRepository.update(categoryId, { defaultQueueId: queueId });
        logger.info({ categoryId, queueId, linkedBy }, 'Category linked to queue');
    }

    async unlinkCategoryFromQueue(categoryId: string, unlinkedBy: string): Promise<void> {
        const category = await categoryRepository.findById(categoryId);
        if (!category) {
            throw new NotFound('Category not found', 'AE-CAT001');
        }

        await categoryRepository.update(categoryId, { defaultQueueId: null });
        logger.info({ categoryId, unlinkedBy }, 'Category unlinked from queue');
    }

    // ─── Category Member Management ──────────────────────────────────────────────

    async getCategoryMembers(categoryId: string): Promise<CategoryMemberResponse[]> {
        const category = await categoryRepository.findById(categoryId);
        if (!category) {
            throw new NotFound('Category not found', 'AE-CAT001');
        }

        const members = await categoryMemberRepository.findMembersByCategoryWithDetails(categoryId);

        return members.map((m) => {
            const user = m.get('user') as User;
            const addedByUser = m.get('addedByUser') as User | null;
            return {
                id: m.id,
                userId: user.id,
                user: {
                    id: user.id,
                    firstName: user.firstName,
                    lastName: user.lastName,
                    email: user.email,
                    role: user.role,
                },
                addedAt: m.addedAt,
                addedBy: addedByUser
                    ? {
                          id: addedByUser.id,
                          firstName: addedByUser.firstName,
                          lastName: addedByUser.lastName,
                      }
                    : null,
            };
        });
    }

    async addCategoryMember(
        categoryId: string,
        userId: string,
        addedBy: string
    ): Promise<CategoryMemberResponse> {
        const category = await categoryRepository.findById(categoryId);
        if (!category) {
            throw new NotFound('Category not found', 'AE-CAT001');
        }

        // Only allow adding members to parent categories
        if (category.parentId !== null) {
            throw new BusinessError(
                'Members can only be assigned to parent categories',
                'AE-CAT010'
            );
        }

        const user = await userRepository.findById(userId);
        if (!user) {
            throw new NotFound('User not found', 'AE-USER001');
        }

        if (user.status !== UserStatus.ACTIVE) {
            throw new BusinessError('User is not active', 'AE-USER005');
        }

        if (user.role !== UserRole.AGENT && user.role !== UserRole.GRO) {
            throw new BusinessError(
                'Only agents and GROs can be assigned to categories',
                'AE-CAT011'
            );
        }

        const isAlreadyMember = await categoryMemberRepository.isMember(categoryId, userId);
        if (isAlreadyMember) {
            throw new Conflict('User is already a member of this category', 'AE-CAT012');
        }

        const member = await categoryMemberRepository.addMember(categoryId, userId, addedBy);

        // Invalidate cache since available agents changed
        await cacheService.invalidateAvailableAgents(categoryId);

        logger.info({ categoryId, userId, addedBy }, 'Member added to category');

        const addedByUser = await userRepository.findById(addedBy);

        return {
            id: member.id,
            userId: user.id,
            user: {
                id: user.id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                role: user.role,
            },
            addedAt: member.addedAt,
            addedBy: addedByUser
                ? {
                      id: addedByUser.id,
                      firstName: addedByUser.firstName,
                      lastName: addedByUser.lastName,
                  }
                : null,
        };
    }

    async removeCategoryMember(
        categoryId: string,
        userId: string,
        removedBy: string
    ): Promise<void> {
        const category = await categoryRepository.findById(categoryId);
        if (!category) {
            throw new NotFound('Category not found', 'AE-CAT001');
        }

        const removed = await categoryMemberRepository.removeMember(categoryId, userId);
        if (!removed) {
            throw new NotFound('Member not found in category', 'AE-CAT013');
        }

        // Invalidate cache since available agents changed
        await cacheService.invalidateAvailableAgents(categoryId);

        logger.info({ categoryId, userId, removedBy }, 'Member removed from category');
    }

    async getAvailableAgentsForCategory(categoryId: string): Promise<UserBasicResponse[]> {
        const category = await categoryRepository.findById(categoryId);
        if (!category) {
            throw new NotFound('Category not found', 'AE-CAT001');
        }

        // Try to get from cache
        const cached = await cacheService.getAvailableAgents<UserBasicResponse[]>(categoryId);
        if (cached) {
            logger.debug({ categoryId }, 'Available agents fetched from cache');
            return cached;
        }

        // Get all active agents (not GRO - they handle escalations, not category assignments)
        const allAgents = await userRepository.findMany({
            status: UserStatus.ACTIVE,
            role: UserRole.AGENT,
        });

        // Get current members
        const currentMembers = await categoryMemberRepository.findMembersByCategory(categoryId);
        const currentMemberIds = new Set(currentMembers.map((m) => m.id));

        // Filter out already assigned
        const availableAgents = allAgents.filter((a) => !currentMemberIds.has(a.id));

        const result = availableAgents.map((a) => ({
            id: a.id,
            firstName: a.firstName,
            lastName: a.lastName,
            email: a.email,
            role: a.role,
        }));

        // Save to cache
        await cacheService.setAvailableAgents(categoryId, result);

        return result;
    }

    async getCategoryLevel(categoryId: string): Promise<number> {
        let level = 1;
        let current = await categoryRepository.findById(categoryId);

        while (current && current.parentId) {
            level++;
            current = await categoryRepository.findById(current.parentId);
        }

        return level;
    }

    private async cascadeDeactivate(
        categoryId: string,
        options?: BaseRepositoryOptions
    ): Promise<void> {
        await categoryRepository.update(categoryId, { isActive: false }, options);

        const children = await categoryRepository.findByParentId(categoryId, options);
        for (const child of children) {
            await this.cascadeDeactivate(child.id, options);
        }
    }

    private async hasActiveCases(categoryId: string): Promise<boolean> {
        const count = await caseRepository.countByCategory(categoryId, [
            CaseStatus.CLOSED,
            CaseStatus.WITHDRAWN,
        ]);
        return count > 0;
    }

    private async toCategoryResponse(category: Category): Promise<CategoryResponse> {
        const level = await this.getCategoryLevel(category.id);

        let defaultQueue: QueueBasicResponse | undefined;
        if (category.defaultQueueId) {
            const queue =
                (category as unknown as { defaultQueue?: Queue }).defaultQueue ||
                (await queueRepository.findById(category.defaultQueueId));
            if (queue) {
                defaultQueue = {
                    id: queue.id,
                    code: queue.code,
                    name: queue.name,
                };
            }
        }

        return {
            id: category.id,
            code: category.code,
            name: category.name,
            description: category.description,
            level,
            parentId: category.parentId,
            defaultQueueId: category.defaultQueueId,
            defaultQueue,
            isSensitive: category.isSensitive,
            isActive: category.isActive,
            sortOrder: category.sortOrder,
            createdAt: category.createdAt,
            updatedAt: category.updatedAt,
        };
    }
}

export const categoryService = new CategoryService();
