import { Op } from 'sequelize';
import { BaseRepository, BaseRepositoryOptions } from './BaseRepository';
import { Session, SessionAttributes, SessionCreationAttributes } from '../models';

export interface CreateSessionDto {
    userId: string;
    refreshToken: string;
    expiresAt: Date;
    deviceInfo?: string;
    ipAddress?: string;
    userAgent?: string;
}

export class SessionRepository extends BaseRepository<
    Session,
    SessionAttributes,
    SessionCreationAttributes
> {
    constructor() {
        super(Session);
    }

    async findByRefreshToken(
        refreshToken: string,
        options?: BaseRepositoryOptions
    ): Promise<Session | null> {
        return this.findOne({ refreshToken } as never, options);
    }

    async findActiveByUserId(userId: string, options?: BaseRepositoryOptions): Promise<Session[]> {
        return this.model.findAll({
            where: {
                userId,
                isRevoked: false,
                expiresAt: { [Op.gt]: new Date() },
            },
            order: [['createdAt', 'DESC']],
            transaction: options?.transaction,
        });
    }

    async findAllByUserId(userId: string, options?: BaseRepositoryOptions): Promise<Session[]> {
        return this.model.findAll({
            where: { userId },
            order: [['createdAt', 'DESC']],
            transaction: options?.transaction,
        });
    }

    async createSession(data: CreateSessionDto, options?: BaseRepositoryOptions): Promise<Session> {
        return this.create(data, options);
    }

    async revokeSession(sessionId: string, options?: BaseRepositoryOptions): Promise<boolean> {
        const session = await this.findById(sessionId, options);
        if (!session) return false;

        await session.update({ isRevoked: true }, { transaction: options?.transaction });
        return true;
    }

    async revokeByRefreshToken(
        refreshToken: string,
        options?: BaseRepositoryOptions
    ): Promise<boolean> {
        const session = await this.findByRefreshToken(refreshToken, options);
        if (!session) return false;

        await session.update({ isRevoked: true }, { transaction: options?.transaction });
        return true;
    }

    async revokeAllUserSessions(userId: string, options?: BaseRepositoryOptions): Promise<number> {
        const [affectedCount] = await this.model.update(
            { isRevoked: true },
            {
                where: {
                    userId,
                    isRevoked: false,
                },
                transaction: options?.transaction,
            }
        );
        return affectedCount;
    }

    async revokeAllExceptCurrent(
        userId: string,
        currentSessionId: string,
        options?: BaseRepositoryOptions
    ): Promise<number> {
        const [affectedCount] = await this.model.update(
            { isRevoked: true },
            {
                where: {
                    userId,
                    id: { [Op.ne]: currentSessionId },
                    isRevoked: false,
                },
                transaction: options?.transaction,
            }
        );
        return affectedCount;
    }

    async updateLastUsed(sessionId: string, options?: BaseRepositoryOptions): Promise<void> {
        await this.update(sessionId, { lastUsedAt: new Date() } as never, options);
    }

    async cleanupExpiredSessions(): Promise<number> {
        const deleted = await this.model.destroy({
            where: {
                [Op.or]: [{ expiresAt: { [Op.lt]: new Date() } }, { isRevoked: true }],
            },
        });
        return deleted;
    }

    async countActiveSessions(userId: string): Promise<number> {
        return this.model.count({
            where: {
                userId,
                isRevoked: false,
                expiresAt: { [Op.gt]: new Date() },
            },
        });
    }
}

export const sessionRepository = new SessionRepository();
