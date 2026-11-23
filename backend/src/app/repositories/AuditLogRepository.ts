import { Op } from 'sequelize';
import {
    BaseRepository,
    PaginationParams,
    PaginatedResult,
    BaseRepositoryOptions,
} from './BaseRepository';
import {
    AuditLog,
    AuditLogAttributes,
    AuditLogCreationAttributes,
    AuditAction,
    UserRole,
    User,
} from '../models';

export interface AuditContext {
    userId: string;
    userName: string;
    userRole: UserRole;
    ipAddress?: string;
    userAgent?: string;
}

export interface AuditLogFilterDto {
    userId?: string;
    action?: AuditAction;
    entityType?: string;
    entityId?: string;
    fromDate?: Date;
    toDate?: Date;
}

export interface CreateAuditLogDto {
    action: AuditAction;
    entityType: string;
    entityId: string;
    description: string;
    oldValues?: Record<string, unknown>;
    newValues?: Record<string, unknown>;
    metadata?: Record<string, unknown>;
}

export class AuditLogRepository extends BaseRepository<
    AuditLog,
    AuditLogAttributes,
    AuditLogCreationAttributes
> {
    constructor() {
        super(AuditLog);
    }

    async createLog(
        log: CreateAuditLogDto,
        context: AuditContext,
        options?: BaseRepositoryOptions
    ): Promise<AuditLog> {
        return this.create(
            {
                ...log,
                userId: context.userId,
                userName: context.userName,
                userRole: context.userRole,
                ipAddress: context.ipAddress,
                userAgent: context.userAgent,
            } as AuditLogCreationAttributes,
            options
        );
    }

    async findWithFilters(
        filters: AuditLogFilterDto,
        pagination: PaginationParams
    ): Promise<PaginatedResult<AuditLog>> {
        const where: Record<string, unknown> = {};

        if (filters.userId) {
            where.userId = filters.userId;
        }

        if (filters.action) {
            where.action = filters.action;
        }

        if (filters.entityType) {
            where.entityType = filters.entityType;
        }

        if (filters.entityId) {
            where.entityId = filters.entityId;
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

        return this.paginate(
            {
                where,
                include: [
                    {
                        model: User,
                        as: 'user',
                        attributes: ['id', 'firstName', 'lastName', 'email'],
                    },
                ],
            },
            pagination
        );
    }

    async findByEntity(entityType: string, entityId: string): Promise<AuditLog[]> {
        return AuditLog.findAll({
            where: { entityType, entityId },
            order: [['createdAt', 'DESC']],
            include: [{ model: User, as: 'user', attributes: ['id', 'firstName', 'lastName'] }],
        });
    }

    async findByUser(
        userId: string,
        pagination: PaginationParams
    ): Promise<PaginatedResult<AuditLog>> {
        return this.paginate({ where: { userId } }, pagination);
    }

    async findRecentByUser(userId: string, limit: number = 20): Promise<AuditLog[]> {
        return AuditLog.findAll({
            where: { userId },
            order: [['createdAt', 'DESC']],
            limit,
        });
    }
}

export const auditLogRepository = new AuditLogRepository();
