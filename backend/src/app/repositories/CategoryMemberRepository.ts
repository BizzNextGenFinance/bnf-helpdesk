import { BaseRepository, BaseRepositoryOptions } from './BaseRepository';
import {
    CategoryMember,
    CategoryMemberAttributes,
    CategoryMemberCreationAttributes,
    User,
    Category,
} from '../models';
import { sequelize } from '../connections/database';
import { Op } from 'sequelize';

export class CategoryMemberRepository extends BaseRepository<
    CategoryMember,
    CategoryMemberAttributes,
    CategoryMemberCreationAttributes
> {
    constructor() {
        super(CategoryMember);
    }

    async addMember(
        categoryId: string,
        userId: string,
        addedBy: string,
        options?: BaseRepositoryOptions
    ): Promise<CategoryMember> {
        return this.create(
            {
                categoryId,
                userId,
                addedBy,
            } as CategoryMemberCreationAttributes,
            options
        );
    }

    async removeMember(
        categoryId: string,
        userId: string,
        options?: BaseRepositoryOptions
    ): Promise<boolean> {
        const member = await this.findOne({ categoryId, userId } as never, options);
        if (!member) return false;

        await member.destroy({ transaction: options?.transaction });
        return true;
    }

    async findMembersByCategory(categoryId: string): Promise<User[]> {
        const members = await CategoryMember.findAll({
            where: { categoryId },
            include: [
                {
                    model: User,
                    as: 'user',
                    where: { status: 'ACTIVE' },
                },
            ],
        });

        return members.map((m) => m.get('user') as User);
    }

    async findMembersByCategoryWithDetails(categoryId: string): Promise<CategoryMember[]> {
        return CategoryMember.findAll({
            where: { categoryId },
            include: [
                {
                    model: User,
                    as: 'user',
                },
                {
                    model: User,
                    as: 'addedByUser',
                },
            ],
        });
    }

    async findCategoriesByMember(userId: string): Promise<Category[]> {
        const memberships = await CategoryMember.findAll({
            where: { userId },
            include: [
                {
                    model: Category,
                    as: 'category',
                },
            ],
        });

        return memberships.map((m) => m.get('category') as Category);
    }

    async isMember(
        categoryId: string,
        userId: string,
        options?: BaseRepositoryOptions
    ): Promise<boolean> {
        return this.exists({ categoryId, userId } as never, options);
    }

    async findAgentsForCategoryOrParent(categoryId: string): Promise<User[]> {
        const category = await Category.findByPk(categoryId, {
            include: [{ model: Category, as: 'parent' }],
        });

        if (!category) return [];

        const targetCategoryId = category.parentId || categoryId;

        return this.findMembersByCategory(targetCategoryId);
    }

    async findAvailableAgentsForCategory(categoryId: string): Promise<User[]> {
        const agents = await this.findAgentsForCategoryOrParent(categoryId);

        const availableAgents = agents.filter(
            (agent) => agent.role === 'AGENT' || agent.role === 'GRO'
        );

        return availableAgents;
    }

    async setMemberships(
        userId: string,
        categoryIds: string[],
        addedBy: string,
        options?: BaseRepositoryOptions
    ): Promise<void> {
        const transaction = options?.transaction || (await sequelize.transaction());
        const shouldCommit = !options?.transaction;

        try {
            await CategoryMember.destroy({
                where: { userId },
                transaction,
            });

            if (categoryIds.length > 0) {
                const memberships = categoryIds.map((categoryId) => ({
                    categoryId,
                    userId,
                    addedBy,
                }));

                await CategoryMember.bulkCreate(memberships, { transaction });
            }

            if (shouldCommit) {
                await transaction.commit();
            }
        } catch (error) {
            if (shouldCommit) {
                await transaction.rollback();
            }
            throw error;
        }
    }

    async countByCategory(categoryId: string): Promise<number> {
        return CategoryMember.count({ where: { categoryId } });
    }
}

export const categoryMemberRepository = new CategoryMemberRepository();
