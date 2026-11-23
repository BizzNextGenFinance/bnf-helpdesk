import { Op } from 'sequelize';
import { BaseRepository, BaseRepositoryOptions } from './BaseRepository';
import {
    PasswordResetToken,
    PasswordResetTokenAttributes,
    PasswordResetTokenCreationAttributes,
} from '../models';

export interface CreatePasswordResetTokenDto {
    userId: string;
    token: string;
    expiresAt: Date;
}

export class PasswordResetTokenRepository extends BaseRepository<
    PasswordResetToken,
    PasswordResetTokenAttributes,
    PasswordResetTokenCreationAttributes
> {
    constructor() {
        super(PasswordResetToken);
    }

    async findByToken(
        token: string,
        options?: BaseRepositoryOptions
    ): Promise<PasswordResetToken | null> {
        return this.findOne({ token } as never, options);
    }

    async findValidByToken(
        token: string,
        options?: BaseRepositoryOptions
    ): Promise<PasswordResetToken | null> {
        return this.model.findOne({
            where: {
                token,
                usedAt: null,
                expiresAt: { [Op.gt]: new Date() },
            },
            transaction: options?.transaction,
        });
    }

    async createToken(
        data: CreatePasswordResetTokenDto,
        options?: BaseRepositoryOptions
    ): Promise<PasswordResetToken> {
        return this.create(data, options);
    }

    async markAsUsed(id: string, options?: BaseRepositoryOptions): Promise<void> {
        await this.model.update(
            { usedAt: new Date() },
            {
                where: { id },
                transaction: options?.transaction,
            }
        );
    }

    async invalidatePreviousTokens(
        userId: string,
        options?: BaseRepositoryOptions
    ): Promise<number> {
        const [affectedCount] = await this.model.update(
            { usedAt: new Date() },
            {
                where: {
                    userId,
                    usedAt: null,
                },
                transaction: options?.transaction,
            }
        );
        return affectedCount;
    }

    async cleanupExpiredTokens(): Promise<number> {
        const deleted = await this.model.destroy({
            where: {
                [Op.or]: [{ expiresAt: { [Op.lt]: new Date() } }, { usedAt: { [Op.ne]: null } }],
            },
        });
        return deleted;
    }

    async countRecentTokens(userId: string, withinMinutes: number): Promise<number> {
        const since = new Date(Date.now() - withinMinutes * 60 * 1000);
        return this.model.count({
            where: {
                userId,
                createdAt: { [Op.gte]: since },
            },
        });
    }
}

export const passwordResetTokenRepository = new PasswordResetTokenRepository();
