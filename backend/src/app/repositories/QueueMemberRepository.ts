import { BaseRepository, BaseRepositoryOptions } from './BaseRepository';
import {
    QueueMember,
    QueueMemberAttributes,
    QueueMemberCreationAttributes,
    User,
    Queue,
} from '../models';
import { sequelize } from '../connections/database';

export class QueueMemberRepository extends BaseRepository<
    QueueMember,
    QueueMemberAttributes,
    QueueMemberCreationAttributes
> {
    constructor() {
        super(QueueMember);
    }

    async addMember(
        queueId: string,
        userId: string,
        addedBy: string,
        options?: BaseRepositoryOptions
    ): Promise<QueueMember> {
        return this.create(
            {
                queueId,
                userId,
                addedBy,
            } as QueueMemberCreationAttributes,
            options
        );
    }

    async removeMember(
        queueId: string,
        userId: string,
        options?: BaseRepositoryOptions
    ): Promise<boolean> {
        const member = await this.findOne({ queueId, userId } as never, options);
        if (!member) return false;

        await member.destroy({ transaction: options?.transaction });
        return true;
    }

    async findMembersByQueue(queueId: string): Promise<User[]> {
        const members = await QueueMember.findAll({
            where: { queueId },
            include: [
                {
                    model: User,
                    as: 'user',
                },
            ],
        });

        return members.map((m) => m.get('user') as User);
    }

    async findQueuesByMember(userId: string): Promise<Queue[]> {
        const memberships = await QueueMember.findAll({
            where: { userId },
            include: [
                {
                    model: Queue,
                    as: 'queue',
                },
            ],
        });

        return memberships.map((m) => m.get('queue') as Queue);
    }

    async isMember(
        queueId: string,
        userId: string,
        options?: BaseRepositoryOptions
    ): Promise<boolean> {
        return this.exists({ queueId, userId } as never, options);
    }

    async setMemberships(
        userId: string,
        queueIds: string[],
        addedBy: string,
        options?: BaseRepositoryOptions
    ): Promise<void> {
        const transaction = options?.transaction || (await sequelize.transaction());
        const shouldCommit = !options?.transaction;

        try {
            await QueueMember.destroy({
                where: { userId },
                transaction,
            });

            if (queueIds.length > 0) {
                const memberships = queueIds.map((queueId) => ({
                    queueId,
                    userId,
                    addedBy,
                }));

                await QueueMember.bulkCreate(memberships, { transaction });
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
}

export const queueMemberRepository = new QueueMemberRepository();
