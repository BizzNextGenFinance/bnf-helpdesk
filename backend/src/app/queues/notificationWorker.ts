import { Worker, Job } from 'bullmq';
import { env } from '../common/config';
import logger from '../common/logger';
import { notificationRepository } from '../repositories';
import { NotificationChannel } from '../models';
import { NotificationJobData, SmsPayload, EmailPayload } from '../types/notification';
import { getSmsProvider, getFallbackSmsProvider, sendSmsWithFallback } from '../providers/sms';
import { getEmailProvider } from '../providers/email';
import { NOTIFICATION_QUEUE_NAME } from './notificationQueue';

const workerLogger = logger.child({ context: 'notification-worker' });

const connection = {
    host: env.redis.host,
    port: env.redis.port,
    password: env.redis.password,
};

async function processSmsJob(job: Job<NotificationJobData>): Promise<void> {
    const { notificationId, payload } = job.data;
    const smsPayload = payload as SmsPayload;

    workerLogger.info(
        { jobId: job.id, notificationId, attempt: job.attemptsMade + 1 },
        'Processing SMS job'
    );

    await notificationRepository.incrementAttempt(notificationId);

    const provider = getSmsProvider();
    const fallback = getFallbackSmsProvider();

    const result = await sendSmsWithFallback(provider, fallback, smsPayload);

    if (result.success) {
        await notificationRepository.markSent(notificationId, result.externalId);
        workerLogger.info(
            { jobId: job.id, notificationId, externalId: result.externalId },
            'SMS sent successfully'
        );
    } else {
        if (job.attemptsMade + 1 >= (job.opts.attempts || env.notification.queue.maxRetries)) {
            await notificationRepository.markFailed(
                notificationId,
                result.error || 'Unknown error'
            );
            workerLogger.error(
                { jobId: job.id, notificationId, error: result.error },
                'SMS failed after max retries'
            );
        }
        throw new Error(result.error || 'SMS send failed');
    }
}

async function processEmailJob(job: Job<NotificationJobData>): Promise<void> {
    const { notificationId, payload } = job.data;
    const emailPayload = payload as EmailPayload;
    const isDirectEmail = notificationId.startsWith('direct-');

    workerLogger.info(
        { jobId: job.id, notificationId, attempt: job.attemptsMade + 1 },
        'Processing email job'
    );

    // Skip DB operations for direct emails (not stored in database)
    if (!isDirectEmail) {
        await notificationRepository.incrementAttempt(notificationId);
    }

    const provider = getEmailProvider();
    const result = await provider.send(emailPayload);

    if (result.success) {
        if (!isDirectEmail) {
            await notificationRepository.markSent(notificationId, result.externalId);
        }
        workerLogger.info(
            { jobId: job.id, notificationId, externalId: result.externalId },
            'Email sent successfully'
        );
    } else {
        if (job.attemptsMade + 1 >= (job.opts.attempts || env.notification.queue.maxRetries)) {
            if (!isDirectEmail) {
                await notificationRepository.markFailed(
                    notificationId,
                    result.error || 'Unknown error'
                );
            }
            workerLogger.error(
                { jobId: job.id, notificationId, error: result.error },
                'Email failed after max retries'
            );
        }
        throw new Error(result.error || 'Email send failed');
    }
}

async function processJob(job: Job<NotificationJobData>): Promise<void> {
    const { channel } = job.data;

    switch (channel) {
        case NotificationChannel.SMS:
            await processSmsJob(job);
            break;
        case NotificationChannel.EMAIL:
            await processEmailJob(job);
            break;
        default:
            workerLogger.warn({ channel }, 'Unknown notification channel');
            throw new Error(`Unknown notification channel: ${channel}`);
    }
}

let worker: Worker<NotificationJobData> | null = null;

export function startNotificationWorker(): Worker<NotificationJobData> {
    if (worker) {
        workerLogger.warn('Notification worker already running');
        return worker;
    }

    worker = new Worker<NotificationJobData>(NOTIFICATION_QUEUE_NAME, processJob, {
        connection,
        concurrency: env.notification.queue.concurrency,
        limiter: {
            max: 100,
            duration: 1000,
        },
    });

    worker.on('completed', (job) => {
        workerLogger.debug(
            { jobId: job.id, notificationId: job.data.notificationId },
            'Job completed'
        );
    });

    worker.on('failed', (job, err) => {
        workerLogger.error(
            {
                jobId: job?.id,
                notificationId: job?.data.notificationId,
                error: err.message,
                attempts: job?.attemptsMade,
            },
            'Job failed'
        );
    });

    worker.on('error', (err) => {
        workerLogger.error({ error: err.message }, 'Worker error');
    });

    worker.on('stalled', (jobId) => {
        workerLogger.warn({ jobId }, 'Job stalled');
    });

    workerLogger.info(
        { concurrency: env.notification.queue.concurrency },
        'Notification worker started'
    );

    return worker;
}

export async function stopNotificationWorker(): Promise<void> {
    if (worker) {
        await worker.close();
        worker = null;
        workerLogger.info('Notification worker stopped');
    }
}

export function getWorker(): Worker<NotificationJobData> | null {
    return worker;
}
