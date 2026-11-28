import { WhereOptions } from 'sequelize';
import {
    BaseRepository,
    PaginationParams,
    PaginatedResult,
    BaseRepositoryOptions,
} from './BaseRepository';
import {
    Document,
    DocumentAttributes,
    DocumentCreationAttributes,
    DocumentStatus,
    DocumentCategory,
} from '../models/Document';
import { User } from '../models/User';

export interface DocumentFilterDto {
    status?: DocumentStatus;
    category?: DocumentCategory;
    uploadedBy?: string;
}

export interface UpdateStatusDto {
    status: DocumentStatus;
    errorMessage?: string | null;
    chunkCount?: number | null;
    processedAt?: Date | null;
}

class DocumentRepository extends BaseRepository<
    Document,
    DocumentAttributes,
    DocumentCreationAttributes
> {
    constructor() {
        super(Document);
    }

    async findByIdWithUploader(
        id: string,
        options?: BaseRepositoryOptions
    ): Promise<Document | null> {
        return Document.findByPk(id, {
            include: [
                {
                    model: User,
                    as: 'uploader',
                    attributes: ['id', 'firstName', 'lastName', 'email'],
                },
            ],
            transaction: options?.transaction,
        });
    }

    async findAllPaginated(
        filters: DocumentFilterDto,
        pagination: PaginationParams,
        options?: BaseRepositoryOptions
    ): Promise<PaginatedResult<Document>> {
        const where: WhereOptions<DocumentAttributes> = {};

        if (filters.status) {
            where.status = filters.status;
        }

        if (filters.category) {
            where.category = filters.category;
        }

        if (filters.uploadedBy) {
            where.uploadedBy = filters.uploadedBy;
        }

        return this.paginate(
            {
                where,
                include: [
                    {
                        model: User,
                        as: 'uploader',
                        attributes: ['id', 'firstName', 'lastName', 'email'],
                    },
                ],
                transaction: options?.transaction,
            },
            pagination
        );
    }

    async findByUploader(
        userId: string,
        options?: BaseRepositoryOptions
    ): Promise<Document[]> {
        return Document.findAll({
            where: { uploadedBy: userId },
            order: [['createdAt', 'DESC']],
            transaction: options?.transaction,
        });
    }

    async updateStatus(
        id: string,
        data: UpdateStatusDto,
        options?: BaseRepositoryOptions
    ): Promise<Document | null> {
        const document = await this.findById(id, options);
        if (!document) return null;

        return document.update(
            {
                status: data.status,
                errorMessage: data.errorMessage ?? null,
                chunkCount: data.chunkCount ?? null,
                processedAt: data.processedAt ?? null,
            },
            { transaction: options?.transaction }
        );
    }

    async findPending(options?: BaseRepositoryOptions): Promise<Document[]> {
        return Document.findAll({
            where: { status: DocumentStatus.PENDING },
            order: [['createdAt', 'ASC']],
            transaction: options?.transaction,
        });
    }

    async findFailed(options?: BaseRepositoryOptions): Promise<Document[]> {
        return Document.findAll({
            where: { status: DocumentStatus.FAILED },
            order: [['createdAt', 'DESC']],
            transaction: options?.transaction,
        });
    }

    async countByStatus(options?: BaseRepositoryOptions): Promise<Record<DocumentStatus, number>> {
        const counts = await Document.findAll({
            attributes: [
                'status',
                [Document.sequelize!.fn('COUNT', Document.sequelize!.col('id')), 'count'],
            ],
            group: ['status'],
            raw: true,
            transaction: options?.transaction,
        });

        const result: Record<DocumentStatus, number> = {
            [DocumentStatus.PENDING]: 0,
            [DocumentStatus.PROCESSING]: 0,
            [DocumentStatus.COMPLETED]: 0,
            [DocumentStatus.FAILED]: 0,
        };

        for (const row of counts as unknown as Array<{ status: DocumentStatus; count: string }>) {
            result[row.status] = parseInt(row.count, 10);
        }

        return result;
    }
}

export const documentRepository = new DocumentRepository();
