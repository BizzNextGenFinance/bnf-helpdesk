import { BaseRepository, BaseRepositoryOptions } from './BaseRepository';
import {
    SlaConfig,
    SlaConfigAttributes,
    SlaConfigCreationAttributes,
    CasePriority,
    SlaType,
    Category,
} from '../models';

export class SlaConfigRepository extends BaseRepository<
    SlaConfig,
    SlaConfigAttributes,
    SlaConfigCreationAttributes
> {
    constructor() {
        super(SlaConfig);
    }

    async findByCategoryAndPriority(
        categoryId: string | null,
        priority: CasePriority | null,
        options?: BaseRepositoryOptions
    ): Promise<SlaConfig[]> {
        const where: Record<string, unknown> = { isActive: true };

        if (categoryId !== undefined) {
            where.categoryId = categoryId;
        }

        if (priority !== undefined) {
            where.priority = priority;
        }

        return SlaConfig.findAll({
            where,
            transaction: options?.transaction,
        });
    }

    async findByCategory(
        categoryId: string,
        options?: BaseRepositoryOptions
    ): Promise<SlaConfig[]> {
        return this.findMany({ categoryId, isActive: true } as never, options);
    }

    async findActive(options?: BaseRepositoryOptions): Promise<SlaConfig[]> {
        return this.findMany({ isActive: true } as never, options);
    }

    async findDefaultConfig(
        slaType: SlaType,
        priority: CasePriority | null
    ): Promise<SlaConfig | null> {
        return SlaConfig.findOne({
            where: {
                categoryId: null,
                priority: priority,
                slaType,
                isActive: true,
            },
        });
    }

    async findEffectiveConfig(
        categoryId: string,
        priority: CasePriority,
        slaType: SlaType
    ): Promise<SlaConfig | null> {
        let config = await SlaConfig.findOne({
            where: {
                categoryId,
                priority,
                slaType,
                isActive: true,
            },
        });

        if (!config) {
            config = await SlaConfig.findOne({
                where: {
                    categoryId,
                    priority: null,
                    slaType,
                    isActive: true,
                },
            });
        }

        if (!config) {
            config = await SlaConfig.findOne({
                where: {
                    categoryId: null,
                    priority,
                    slaType,
                    isActive: true,
                },
            });
        }

        if (!config) {
            config = await SlaConfig.findOne({
                where: {
                    categoryId: null,
                    priority: null,
                    slaType,
                    isActive: true,
                },
            });
        }

        return config;
    }

    async findWithCategory(slaConfigId: string): Promise<SlaConfig | null> {
        return SlaConfig.findByPk(slaConfigId, {
            include: [
                {
                    model: Category,
                    as: 'category',
                },
            ],
        });
    }
}

export const slaConfigRepository = new SlaConfigRepository();
