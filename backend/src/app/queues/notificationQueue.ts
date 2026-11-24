import { Queue, QueueEvents } from 'bullmq';
import { env } from '../common/config';
import logger from '../common/logger';
import { NotificationJobData } from '../types/notification';

const queueLogger = logger.child({ context: 'notification-queue' });

const connection = {
    host: env.redis.host,
    port: env.redis.port,
    password: env.redis.password,
};

export const NOTIFICATION_QUEUE_NAME = 'notification-queue';

export const notificationQueue = new Queue<NotificationJobData>(NOTIFICATION_QUEUE_NAME, {
    connection,
    defaultJobOptions: {
        attempts: env.notification.queue.maxRetries,
        backoff: {
            type: 'exponential',
            delay: env.notification.queue.retryDelayMs,
        },
        removeOnComplete: {
            age: 24 * 3600,
            count: 1000,
        },
        removeOnFail: {
            age: 7 * 24 * 3600,
        },
    },
});

export const notificationQueueEvents = new QueueEvents(NOTIFICATION_QUEUE_NAME, { connection });

notificationQueueEvents.on('completed', ({ jobId }) => {
    queueLogger.debug({ jobId }, 'Notification job completed');
});

notificationQueueEvents.on('failed', ({ jobId, failedReason }) => {
    queueLogger.error({ jobId, failedReason }, 'Notification job failed');
});

notificationQueueEvents.on('stalled', ({ jobId }) => {
    queueLogger.warn({ jobId }, 'Notification job stalled');
});

export interface AddNotificationJobOptions {
    priority?: number;
    delay?: number;
    jobId?: string;
}

export async function addSmsJob(
    data: NotificationJobData,
    options?: AddNotificationJobOptions
): Promise<string> {
    const job = await notificationQueue.add('sms', data, {
        priority: options?.priority || 2,
        delay: options?.delay,
        jobId: options?.jobId,
    });

    queueLogger.info(
        { jobId: job.id, notificationId: data.notificationId },
        'SMS job added to queue'
    );

    return job.id!;
}

export async function addEmailJob(
    data: NotificationJobData,
    options?: AddNotificationJobOptions
): Promise<string> {
    const job = await notificationQueue.add('email', data, {
        priority: options?.priority || 3,
        delay: options?.delay,
        jobId: options?.jobId,
    });

    queueLogger.info(
        { jobId: job.id, notificationId: data.notificationId },
        'Email job added to queue'
    );

    return job.id!;
}

export async function getQueueStats(): Promise<{
    waiting: number;
    active: number;
    completed: number;
    failed: number;
    delayed: number;
}> {
    const [waiting, active, completed, failed, delayed] = await Promise.all([
        notificationQueue.getWaitingCount(),
        notificationQueue.getActiveCount(),
        notificationQueue.getCompletedCount(),
        notificationQueue.getFailedCount(),
        notificationQueue.getDelayedCount(),
    ]);

    return { waiting, active, completed, failed, delayed };
}

export async function retryFailedJobs(): Promise<number> {
    const failedJobs = await notificationQueue.getFailed();
    let retried = 0;

    for (const job of failedJobs) {
        await job.retry();
        retried++;
    }

    queueLogger.info({ retried }, 'Retried failed notification jobs');
    return retried;
}

export async function cleanQueue(): Promise<void> {
    await notificationQueue.clean(24 * 3600 * 1000, 100, 'completed');
    await notificationQueue.clean(7 * 24 * 3600 * 1000, 100, 'failed');
    queueLogger.info('Notification queue cleaned');
}

export async function closeQueue(): Promise<void> {
    await notificationQueue.close();
    await notificationQueueEvents.close();
    queueLogger.info('Notification queue closed');
}
