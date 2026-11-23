import { BaseRepository, BaseRepositoryOptions } from './BaseRepository';
import {
    InAppNotification,
    InAppNotificationAttributes,
    InAppNotificationCreationAttributes,
    NotificationPriority,
    Case,
} from '../models';

export class InAppNotificationRepository extends BaseRepository<
    InAppNotification,
    InAppNotificationAttributes,
    InAppNotificationCreationAttributes
> {
    constructor() {
        super(InAppNotification);
    }

    async findByUser(
        userId: string,
        options?: { unreadOnly?: boolean; limit?: number }
    ): Promise<InAppNotification[]> {
        const where: Record<string, unknown> = { userId };

        if (options?.unreadOnly) {
            where.isRead = false;
        }

        return InAppNotification.findAll({
            where,
            order: [['createdAt', 'DESC']],
            limit: options?.limit || 50,
        });
    }

    async createForUser(
        userId: string,
        type: string,
        title: string,
        message: string,
        options?: {
            priority?: NotificationPriority;
            caseId?: string;
            linkUrl?: string;
            transaction?: BaseRepositoryOptions['transaction'];
        }
    ): Promise<InAppNotification> {
        return this.create(
            {
                userId,
                type,
                title,
                message,
                priority: options?.priority || NotificationPriority.MEDIUM,
                caseId: options?.caseId,
                linkUrl: options?.linkUrl,
            } as InAppNotificationCreationAttributes,
            { transaction: options?.transaction }
        );
    }

    async markRead(notificationId: string, options?: BaseRepositoryOptions): Promise<void> {
        await this.update(
            notificationId,
            {
                isRead: true,
                readAt: new Date(),
            } as never,
            options
        );
    }

    async markAllRead(userId: string, options?: BaseRepositoryOptions): Promise<number> {
        const [affectedCount] = await InAppNotification.update(
            { isRead: true, readAt: new Date() },
            {
                where: { userId, isRead: false },
                transaction: options?.transaction,
            }
        );

        return affectedCount;
    }

    async countUnread(userId: string, options?: BaseRepositoryOptions): Promise<number> {
        return this.count({ userId, isRead: false } as never, options);
    }

    async findWithCase(notificationId: string): Promise<InAppNotification | null> {
        return InAppNotification.findByPk(notificationId, {
            include: [
                {
                    model: Case,
                    as: 'case',
                },
            ],
        });
    }
}

export const inAppNotificationRepository = new InAppNotificationRepository();
