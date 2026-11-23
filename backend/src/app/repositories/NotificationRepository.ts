import { Op } from 'sequelize';
import { BaseRepository, BaseRepositoryOptions } from './BaseRepository';
import {
    Notification,
    NotificationAttributes,
    NotificationCreationAttributes,
    NotificationStatus,
    Case,
} from '../models';

export class NotificationRepository extends BaseRepository<
    Notification,
    NotificationAttributes,
    NotificationCreationAttributes
> {
    constructor() {
        super(Notification);
    }

    async findPending(options?: BaseRepositoryOptions): Promise<Notification[]> {
        return this.findMany({ status: NotificationStatus.PENDING } as never, options);
    }

    async findFailed(options?: BaseRepositoryOptions): Promise<Notification[]> {
        return this.findMany({ status: NotificationStatus.FAILED } as never, options);
    }

    async findByCase(caseId: string, options?: BaseRepositoryOptions): Promise<Notification[]> {
        return this.findMany({ caseId } as never, options);
    }

    async markSent(
        notificationId: string,
        externalId?: string,
        options?: BaseRepositoryOptions
    ): Promise<void> {
        await this.update(
            notificationId,
            {
                status: NotificationStatus.SENT,
                sentAt: new Date(),
                externalId,
            } as never,
            options
        );
    }

    async markDelivered(notificationId: string, options?: BaseRepositoryOptions): Promise<void> {
        await this.update(
            notificationId,
            {
                status: NotificationStatus.DELIVERED,
                deliveredAt: new Date(),
            } as never,
            options
        );
    }

    async markFailed(
        notificationId: string,
        error: string,
        options?: BaseRepositoryOptions
    ): Promise<void> {
        await this.update(
            notificationId,
            {
                status: NotificationStatus.FAILED,
                failedAt: new Date(),
                failureReason: error,
            } as never,
            options
        );
    }

    async incrementAttempt(notificationId: string, options?: BaseRepositoryOptions): Promise<void> {
        const notification = await this.findById(notificationId, options);
        if (!notification) return;

        await notification.update(
            {
                attempts: notification.attempts + 1,
            },
            { transaction: options?.transaction }
        );
    }

    async findForRetry(maxAttempts: number): Promise<Notification[]> {
        return Notification.findAll({
            where: {
                status: NotificationStatus.FAILED,
                attempts: { [Op.lt]: maxAttempts },
            },
        });
    }

    async findWithCase(notificationId: string): Promise<Notification | null> {
        return Notification.findByPk(notificationId, {
            include: [
                {
                    model: Case,
                    as: 'case',
                },
            ],
        });
    }
}

export const notificationRepository = new NotificationRepository();
