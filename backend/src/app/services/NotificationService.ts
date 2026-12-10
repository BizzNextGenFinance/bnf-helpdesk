import { env } from '../common/config';
import logger from '../common/logger';
import { NotFound, BusinessError } from '../common/error';
import {
    notificationRepository,
    notificationTemplateRepository,
    inAppNotificationRepository,
} from '../repositories';
import {
    Notification,
    NotificationChannel,
    NotificationStatus,
    NotificationPriority,
} from '../models';
import { templateService } from './TemplateService';
import { addSmsJob, addEmailJob, getQueueStats } from '../queues/notificationQueue';
import { getSmsProvider } from '../providers/sms';
import { getEmailProvider } from '../providers/email';
import {
    SendSmsDto,
    SendEmailDto,
    SendInAppDto,
    SendNotificationDto,
    BulkNotificationDto,
    NotificationServiceResponse,
    BulkNotificationResponse,
    NotificationHistoryItem,
    NotificationHealthStatus,
    SmsPayload,
    EmailPayload,
} from '../types/notification';

const serviceLogger = logger.child({ context: 'notification-service' });

class NotificationService {
    async send(dto: SendNotificationDto): Promise<NotificationServiceResponse> {
        switch (dto.channel) {
            case NotificationChannel.SMS:
                if (!dto.recipientMobile) {
                    throw new BusinessError('Mobile number required for SMS', 'AE-NOTIF007');
                }
                return this.sendSms({
                    recipientId: dto.recipientId,
                    recipientType: dto.recipientType,
                    mobile: dto.recipientMobile,
                    templateCode: dto.templateCode!,
                    variables: dto.variables || {},
                    caseId: dto.caseId,
                    priority: dto.priority,
                });

            case NotificationChannel.EMAIL:
                if (!dto.recipientEmail) {
                    throw new BusinessError('Email required for email notification', 'AE-NOTIF007');
                }
                return this.sendEmail({
                    recipientId: dto.recipientId,
                    recipientType: dto.recipientType,
                    email: dto.recipientEmail,
                    templateCode: dto.templateCode!,
                    variables: dto.variables || {},
                    caseId: dto.caseId,
                    priority: dto.priority,
                    replyTo: dto.replyTo,
                    inReplyTo: dto.inReplyTo,
                    references: dto.references,
                    messageId: dto.messageId,
                    attachments: dto.attachments,
                });

            case NotificationChannel.IN_APP:
                if (!dto.body) {
                    throw new BusinessError('Body required for in-app notification', 'AE-NOTIF007');
                }
                await this.sendInApp({
                    userId: dto.recipientId,
                    type: 'NOTIFICATION',
                    title: dto.subject || 'Notification',
                    message: dto.body,
                    caseId: dto.caseId,
                    priority: dto.priority,
                });
                return {
                    notificationId: '',
                    channel: NotificationChannel.IN_APP,
                    status: NotificationStatus.SENT,
                    queued: false,
                };

            default:
                throw new BusinessError(
                    `Unsupported notification channel: ${dto.channel}`,
                    'AE-NOTIF012'
                );
        }
    }

    async sendSms(dto: SendSmsDto): Promise<NotificationServiceResponse> {
        if (!env.notification.sms.enabled) {
            serviceLogger.warn('SMS notifications disabled');
            throw new BusinessError('SMS notifications are disabled', 'AE-NOTIF010');
        }

        const rendered = await templateService.renderTemplate(dto.templateCode, dto.variables);

        const notification = await notificationRepository.create({
            channel: NotificationChannel.SMS,
            recipientType: dto.recipientType,
            recipientId: dto.recipientId,
            recipientMobile: dto.mobile,
            templateId: (await notificationTemplateRepository.findByCode(dto.templateCode))?.id,
            body: rendered.body,
            caseId: dto.caseId,
            status: NotificationStatus.PENDING,
        });

        const template = await notificationTemplateRepository.findByCode(dto.templateCode);
        const dltTemplateId = template?.id;

        const payload: SmsPayload = {
            to: dto.mobile,
            message: rendered.body,
            templateId: template?.id,
            dltTemplateId,
        };

        await addSmsJob(
            {
                notificationId: notification.id,
                channel: NotificationChannel.SMS,
                payload,
                attempt: 0,
            },
            {
                priority: this.getPriorityValue(dto.priority),
            }
        );

        serviceLogger.info(
            { notificationId: notification.id, templateCode: dto.templateCode },
            'SMS notification queued'
        );

        return {
            notificationId: notification.id,
            channel: NotificationChannel.SMS,
            status: NotificationStatus.PENDING,
            queued: true,
        };
    }

    async sendEmail(dto: SendEmailDto): Promise<NotificationServiceResponse> {
        if (!env.notification.email.enabled) {
            serviceLogger.warn('Email notifications disabled');
            throw new BusinessError('Email notifications are disabled', 'AE-NOTIF011');
        }

        const rendered = await templateService.renderTemplate(dto.templateCode, dto.variables);

        if (!rendered.subject) {
            throw new BusinessError('Email template must have a subject', 'AE-NOTIF002');
        }

        const notification = await notificationRepository.create({
            channel: NotificationChannel.EMAIL,
            recipientType: dto.recipientType,
            recipientId: dto.recipientId,
            recipientEmail: dto.email,
            templateId: (await notificationTemplateRepository.findByCode(dto.templateCode))?.id,
            subject: rendered.subject,
            body: rendered.body,
            caseId: dto.caseId,
            status: NotificationStatus.PENDING,
        });

        const payload: EmailPayload = {
            to: dto.email,
            subject: rendered.subject,
            body: rendered.body,
            htmlBody: rendered.body,
            attachments: dto.attachments,
            replyTo: dto.replyTo,
            inReplyTo: dto.inReplyTo,
            references: dto.references,
            messageId: dto.messageId,
        };

        await addEmailJob(
            {
                notificationId: notification.id,
                channel: NotificationChannel.EMAIL,
                payload,
                attempt: 0,
            },
            {
                priority: this.getPriorityValue(dto.priority),
            }
        );

        serviceLogger.info(
            { notificationId: notification.id, templateCode: dto.templateCode },
            'Email notification queued'
        );

        return {
            notificationId: notification.id,
            channel: NotificationChannel.EMAIL,
            status: NotificationStatus.PENDING,
            queued: true,
        };
    }

    async sendEmailDirect(dto: {
        to: string;
        subject: string;
        body: string;
    }): Promise<void> {
        if (!env.notification.email.enabled) {
            serviceLogger.warn('Email notifications disabled, skipping direct email');
            return;
        }

        const payload: EmailPayload = {
            to: dto.to,
            subject: dto.subject,
            body: dto.body,
            htmlBody: dto.body,
        };

        await addEmailJob(
            {
                notificationId: `direct-${Date.now()}`,
                channel: NotificationChannel.EMAIL,
                payload,
                attempt: 0,
            },
            {
                priority: this.getPriorityValue(NotificationPriority.HIGH),
            }
        );

        serviceLogger.info({ to: dto.to, subject: dto.subject }, 'Direct email queued');
    }

    async sendInApp(dto: SendInAppDto): Promise<string> {
        const notification = await inAppNotificationRepository.createForUser(
            dto.userId,
            dto.type,
            dto.title,
            dto.message,
            {
                priority: dto.priority,
                caseId: dto.caseId,
                linkUrl: dto.linkUrl,
            }
        );

        serviceLogger.info(
            { notificationId: notification.id, userId: dto.userId, type: dto.type },
            'In-app notification created'
        );

        return notification.id;
    }

    async sendBulk(dto: BulkNotificationDto): Promise<BulkNotificationResponse> {
        const successful: NotificationServiceResponse[] = [];
        const failed: Array<{ index: number; error: string; errorCode?: string }> = [];

        for (let i = 0; i < dto.notifications.length; i++) {
            try {
                const result = await this.send(dto.notifications[i]);
                successful.push(result);
            } catch (error) {
                const err = error as Error & { code?: string };
                failed.push({
                    index: i,
                    error: err.message,
                    errorCode: err.code,
                });
            }
        }

        serviceLogger.info(
            {
                total: dto.notifications.length,
                successful: successful.length,
                failed: failed.length,
            },
            'Bulk notification completed'
        );

        return { successful, failed };
    }

    async retry(notificationId: string): Promise<NotificationServiceResponse> {
        const notification = await notificationRepository.findById(notificationId);

        if (!notification) {
            throw new NotFound('Notification not found', 'AE-NOTIF001');
        }

        if (notification.status !== NotificationStatus.FAILED) {
            throw new BusinessError('Only failed notifications can be retried', 'AE-NOTIF008');
        }

        if (notification.attempts >= env.notification.queue.maxRetries) {
            throw new BusinessError('Max retry attempts exceeded', 'AE-NOTIF009');
        }

        await notificationRepository.update(notificationId, {
            status: NotificationStatus.PENDING,
        } as never);

        if (notification.channel === NotificationChannel.SMS) {
            const payload: SmsPayload = {
                to: notification.recipientMobile!,
                message: notification.body,
            };

            await addSmsJob({
                notificationId: notification.id,
                channel: NotificationChannel.SMS,
                payload,
                attempt: notification.attempts,
            });
        } else if (notification.channel === NotificationChannel.EMAIL) {
            const payload: EmailPayload = {
                to: notification.recipientEmail!,
                subject: notification.subject!,
                body: notification.body,
            };

            await addEmailJob({
                notificationId: notification.id,
                channel: NotificationChannel.EMAIL,
                payload,
                attempt: notification.attempts,
            });
        }

        serviceLogger.info({ notificationId }, 'Notification retry queued');

        return {
            notificationId,
            channel: notification.channel,
            status: NotificationStatus.PENDING,
            queued: true,
        };
    }

    async getHistory(caseId: string): Promise<NotificationHistoryItem[]> {
        const notifications = await notificationRepository.findByCase(caseId);

        return notifications.map((n) => ({
            id: n.id,
            channel: n.channel,
            status: n.status,
            recipientType: n.recipientType,
            recipientEmail: n.recipientEmail,
            recipientMobile: n.recipientMobile,
            subject: n.subject,
            body: n.body,
            sentAt: n.sentAt,
            deliveredAt: n.deliveredAt,
            failedAt: n.failedAt,
            failureReason: n.failureReason,
            attempts: n.attempts,
            createdAt: n.createdAt,
        }));
    }

    async getById(notificationId: string): Promise<Notification> {
        const notification = await notificationRepository.findById(notificationId);

        if (!notification) {
            throw new NotFound('Notification not found', 'AE-NOTIF001');
        }

        return notification;
    }

    async getHealthStatus(): Promise<NotificationHealthStatus> {
        const smsProvider = getSmsProvider();
        const emailProvider = getEmailProvider();
        const queueStats = await getQueueStats();

        const [smsHealthy, emailHealthy] = await Promise.all([
            smsProvider.checkHealth(),
            emailProvider.checkHealth(),
        ]);

        let smsBalance: number | undefined;
        if (smsProvider.getBalance) {
            smsBalance = await smsProvider.getBalance();
        }

        return {
            sms: {
                enabled: env.notification.sms.enabled,
                provider: smsProvider.name,
                healthy: smsHealthy,
                balance: smsBalance,
            },
            email: {
                enabled: env.notification.email.enabled,
                provider: emailProvider.name,
                healthy: emailHealthy,
            },
            queue: {
                connected: true,
                pending: queueStats.waiting + queueStats.delayed,
                failed: queueStats.failed,
            },
        };
    }

    private getPriorityValue(priority?: NotificationPriority): number {
        switch (priority) {
            case NotificationPriority.CRITICAL:
                return 1;
            case NotificationPriority.HIGH:
                return 2;
            case NotificationPriority.MEDIUM:
                return 3;
            case NotificationPriority.LOW:
                return 4;
            default:
                return 3;
        }
    }
}

export const notificationService = new NotificationService();
