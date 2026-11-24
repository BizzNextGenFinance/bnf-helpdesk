import { BaseRepository, BaseRepositoryOptions } from './BaseRepository';
import { Category, CategoryAttributes, CategoryCreationAttributes, Queue } from '../models';
import { Op } from 'sequelize';

export interface CategoryFilterDto {
    isActive?: boolean;
    parentId?: string | null;
    isSensitive?: boolean;
    search?: string;
}

export class CategoryRepository extends BaseRepository<
    Category,
    CategoryAttributes,
    CategoryCreationAttributes
> {
    constructor() {
        super(Category);
    }

    async findByCode(code: string, options?: BaseRepositoryOptions): Promise<Category | null> {
        return this.findOne({ code } as never, options);
    }

    async findByParentId(
        parentId: string | null,
        options?: BaseRepositoryOptions
    ): Promise<Category[]> {
        return this.findMany({ parentId } as never, options);
    }

    async findActive(options?: BaseRepositoryOptions): Promise<Category[]> {
        return Category.findAll({
            where: { isActive: true },
            order: [
                ['sortOrder', 'ASC'],
                ['name', 'ASC'],
            ],
            transaction: options?.transaction,
        });
    }

    async findSensitive(options?: BaseRepositoryOptions): Promise<Category[]> {
        return this.findMany({ isSensitive: true, isActive: true } as never, options);
    }

    async findWithFilters(filters: CategoryFilterDto): Promise<Category[]> {
        const where: Record<string, unknown> = {};

        if (filters.isActive !== undefined) {
            where.isActive = filters.isActive;
        }

        if (filters.parentId !== undefined) {
            where.parentId = filters.parentId;
        }

        if (filters.isSensitive !== undefined) {
            where.isSensitive = filters.isSensitive;
        }

        if (filters.search) {
            where[Op.or as unknown as string] = [
                { name: { [Op.iLike]: `%${filters.search}%` } },
                { code: { [Op.iLike]: `%${filters.search}%` } },
            ];
        }

        return Category.findAll({
            where,
            order: [
                ['sortOrder', 'ASC'],
                ['name', 'ASC'],
            ],
            include: [
                {
                    model: Queue,
                    as: 'defaultQueue',
                    required: false,
                },
            ],
        });
    }

    async findWithSubcategories(): Promise<Array<Category & { subcategories: Category[] }>> {
        const parentCategories = await Category.findAll({
            where: {
                parentId: null,
                isActive: true,
            },
            include: [
                {
                    model: Category,
                    as: 'subcategories',
                    where: { isActive: true },
                    required: false,
                },
            ],
            order: [
                ['sortOrder', 'ASC'],
                ['name', 'ASC'],
                [{ model: Category, as: 'subcategories' }, 'sortOrder', 'ASC'],
            ],
        });

        return parentCategories as Array<Category & { subcategories: Category[] }>;
    }

    async findParent(categoryId: string): Promise<Category | null> {
        const category = await this.findById(categoryId);
        if (!category || !category.parentId) return null;

        return this.findById(category.parentId);
    }

    async getDefaultQueue(categoryId: string): Promise<Queue | null> {
        const category = await Category.findByPk(categoryId, {
            include: [
                {
                    model: Queue,
                    as: 'defaultQueue',
                },
            ],
        });

        return (category?.get('defaultQueue') as Queue) || null;
    }

    async isSensitive(categoryId: string): Promise<boolean> {
        const category = await this.findById(categoryId);
        if (!category) return false;

        if (category.isSensitive) return true;

        if (category.parentId) {
            const parent = await this.findById(category.parentId);
            return parent?.isSensitive ?? false;
        }

        return false;
    }
}

export const categoryRepository = new CategoryRepository();
