import { Op } from 'sequelize';
import { BaseRepository, BaseRepositoryOptions } from './BaseRepository';
import {
    AgentPresence,
    AgentPresenceAttributes,
    AgentPresenceCreationAttributes,
    AgentPresenceStatus,
    User,
} from '../models';

export class AgentPresenceRepository extends BaseRepository<
    AgentPresence,
    AgentPresenceAttributes,
    AgentPresenceCreationAttributes
> {
    constructor() {
        super(AgentPresence);
    }

    async findByUserId(
        userId: string,
        options?: BaseRepositoryOptions
    ): Promise<AgentPresence | null> {
        return this.findOne({ userId } as never, options);
    }

    async findBySocketId(
        socketId: string,
        options?: BaseRepositoryOptions
    ): Promise<AgentPresence | null> {
        return this.findOne({ socketId } as never, options);
    }

    async findOnlineAgents(options?: BaseRepositoryOptions): Promise<AgentPresence[]> {
        return this.model.findAll({
            where: {
                socketId: { [Op.ne]: null },
                status: { [Op.ne]: AgentPresenceStatus.OFFLINE },
            },
            include: [
                {
                    model: User,
                    as: 'user',
                    attributes: ['id', 'firstName', 'lastName', 'role', 'email'],
                },
            ],
            transaction: options?.transaction,
        });
    }

    async findByStatus(
        status: AgentPresenceStatus,
        options?: BaseRepositoryOptions
    ): Promise<AgentPresence[]> {
        return this.model.findAll({
            where: { status },
            include: [
                {
                    model: User,
                    as: 'user',
                    attributes: ['id', 'firstName', 'lastName', 'role', 'email'],
                },
            ],
            transaction: options?.transaction,
        });
    }

    async findAvailableAgents(options?: BaseRepositoryOptions): Promise<AgentPresence[]> {
        return this.findByStatus(AgentPresenceStatus.AVAILABLE, options);
    }

    async upsertPresence(
        userId: string,
        data: Partial<AgentPresenceCreationAttributes>,
        options?: BaseRepositoryOptions
    ): Promise<AgentPresence> {
        const existing = await this.findByUserId(userId, options);

        if (existing) {
            await existing.update(data as never, { transaction: options?.transaction });
            return existing;
        }

        return this.create(
            {
                userId,
                status: AgentPresenceStatus.OFFLINE,
                lastHeartbeat: new Date(),
                ...data,
            } as AgentPresenceCreationAttributes,
            options
        );
    }

    async setOnline(
        userId: string,
        socketId: string,
        options?: BaseRepositoryOptions
    ): Promise<AgentPresence> {
        return this.upsertPresence(
            userId,
            {
                socketId,
                status: AgentPresenceStatus.AVAILABLE,
                connectedAt: new Date(),
                disconnectedAt: null,
                lastHeartbeat: new Date(),
            },
            options
        );
    }

    async setOffline(userId: string, options?: BaseRepositoryOptions): Promise<void> {
        const presence = await this.findByUserId(userId, options);
        if (presence) {
            await presence.update(
                {
                    socketId: null,
                    status: AgentPresenceStatus.OFFLINE,
                    disconnectedAt: new Date(),
                } as never,
                { transaction: options?.transaction }
            );
        }
    }

    async updateStatus(
        userId: string,
        status: AgentPresenceStatus,
        options?: BaseRepositoryOptions
    ): Promise<void> {
        const presence = await this.findByUserId(userId, options);
        if (presence) {
            await presence.update({ status } as never, { transaction: options?.transaction });
        }
    }

    async updateHeartbeat(userId: string, options?: BaseRepositoryOptions): Promise<void> {
        const presence = await this.findByUserId(userId, options);
        if (presence) {
            await presence.update({ lastHeartbeat: new Date() } as never, {
                transaction: options?.transaction,
            });
        }
    }

    async updateActiveCaseCount(
        userId: string,
        count: number,
        options?: BaseRepositoryOptions
    ): Promise<void> {
        const presence = await this.findByUserId(userId, options);
        if (presence) {
            await presence.update({ activeCaseCount: count } as never, {
                transaction: options?.transaction,
            });
        }
    }

    async incrementActiveCaseCount(userId: string, options?: BaseRepositoryOptions): Promise<void> {
        await this.model.increment('activeCaseCount', {
            by: 1,
            where: { userId },
            transaction: options?.transaction,
        });
    }

    async decrementActiveCaseCount(userId: string, options?: BaseRepositoryOptions): Promise<void> {
        await this.model.decrement('activeCaseCount', {
            by: 1,
            where: { userId, activeCaseCount: { [Op.gt]: 0 } },
            transaction: options?.transaction,
        });
    }

    async findStaleConnections(timeoutMs: number): Promise<AgentPresence[]> {
        const cutoff = new Date(Date.now() - timeoutMs);
        return this.model.findAll({
            where: {
                socketId: { [Op.ne]: null },
                lastHeartbeat: { [Op.lt]: cutoff },
            },
        });
    }

    async markStaleAsOffline(timeoutMs: number): Promise<number> {
        const cutoff = new Date(Date.now() - timeoutMs);
        const [affectedCount] = await this.model.update(
            {
                socketId: null,
                status: AgentPresenceStatus.OFFLINE,
                disconnectedAt: new Date(),
            } as never,
            {
                where: {
                    socketId: { [Op.ne]: null },
                    lastHeartbeat: { [Op.lt]: cutoff },
                },
            }
        );
        return affectedCount;
    }

    async countOnlineByStatus(): Promise<Record<AgentPresenceStatus, number>> {
        const counts: Record<AgentPresenceStatus, number> = {
            [AgentPresenceStatus.AVAILABLE]: 0,
            [AgentPresenceStatus.BUSY]: 0,
            [AgentPresenceStatus.AWAY]: 0,
            [AgentPresenceStatus.OFFLINE]: 0,
        };

        const results = await this.model.findAll({
            attributes: [
                'status',
                [this.model.sequelize!.fn('COUNT', this.model.sequelize!.col('id')), 'count'],
            ],
            where: {
                socketId: { [Op.ne]: null },
            },
            group: ['status'],
            raw: true,
        });

        for (const result of results as unknown as Array<{
            status: AgentPresenceStatus;
            count: string;
        }>) {
            counts[result.status] = parseInt(result.count, 10);
        }

        return counts;
    }

    async getPresenceWithUser(userId: string): Promise<AgentPresence | null> {
        return this.model.findOne({
            where: { userId },
            include: [
                {
                    model: User,
                    as: 'user',
                    attributes: ['id', 'firstName', 'lastName', 'role', 'email'],
                },
            ],
        });
    }
}

export const agentPresenceRepository = new AgentPresenceRepository();
