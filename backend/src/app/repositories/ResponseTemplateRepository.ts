import { BaseRepository, BaseRepositoryOptions } from './BaseRepository';
import {
    ResponseTemplate,
    ResponseTemplateAttributes,
    ResponseTemplateCreationAttributes,
    ResponseTemplateType,
} from '../models/ResponseTemplate';

export interface ResponseTemplateFilterDto {
    type?: ResponseTemplateType;
    categoryId?: string;
    isActive?: boolean;
    tags?: string[];
}

export class ResponseTemplateRepository extends BaseRepository<
    ResponseTemplate,
    ResponseTemplateAttributes,
    ResponseTemplateCreationAttributes
> {
    constructor() {
        super(ResponseTemplate);
    }

    async findByCode(
        code: string,
        options?: BaseRepositoryOptions
    ): Promise<ResponseTemplate | null> {
        return this.findOne({ code } as never, options);
    }

    async findByType(
        type: ResponseTemplateType,
        options?: BaseRepositoryOptions
    ): Promise<ResponseTemplate[]> {
        return ResponseTemplate.findAll({
            where: { type, isActive: true },
            order: [
                ['sortOrder', 'ASC'],
                ['name', 'ASC'],
            ],
            transaction: options?.transaction,
        });
    }

    async findByCategory(
        categoryId: string,
        options?: BaseRepositoryOptions
    ): Promise<ResponseTemplate[]> {
        return ResponseTemplate.findAll({
            where: { categoryId, isActive: true },
            order: [
                ['sortOrder', 'ASC'],
                ['name', 'ASC'],
            ],
            transaction: options?.transaction,
        });
    }

    async findActive(options?: BaseRepositoryOptions): Promise<ResponseTemplate[]> {
        return ResponseTemplate.findAll({
            where: { isActive: true },
            order: [
                ['sortOrder', 'ASC'],
                ['name', 'ASC'],
            ],
            transaction: options?.transaction,
        });
    }

    async findWithFilters(filters: ResponseTemplateFilterDto): Promise<ResponseTemplate[]> {
        const where: Record<string, unknown> = { isActive: true };

        if (filters.type) {
            where.type = filters.type;
        }

        if (filters.categoryId) {
            where.categoryId = filters.categoryId;
        }

        if (filters.isActive !== undefined) {
            where.isActive = filters.isActive;
        }

        return ResponseTemplate.findAll({
            where,
            order: [
                ['sortOrder', 'ASC'],
                ['name', 'ASC'],
            ],
        });
    }
}

export const responseTemplateRepository = new ResponseTemplateRepository();
