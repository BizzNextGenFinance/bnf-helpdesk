import { EventEmitter } from 'events';
import logger from '../common/logger';
import { env } from '../common/config';
import { notificationService } from '../services/NotificationService';
import {
    NotificationEventPayload,
    NotificationChannel,
    NotificationPriority,
} from '../types/notification';

const eventLogger = logger.child({ context: 'notification-events' });

export const notificationEventEmitter = new EventEmitter();

notificationEventEmitter.on('case:created', async (payload: NotificationEventPayload) => {
    try {
        eventLogger.info(
            { caseNumber: payload.caseNumber },
            'Processing case:created notification'
        );

        if (payload.customerMobile) {
            await notificationService.send({
                channel: NotificationChannel.SMS,
                recipientId: payload.customerId!,
                recipientType: 'CUSTOMER',
                recipientMobile: payload.customerMobile,
                templateCode: 'CASE_ACK_SMS',
                variables: {
                    customerName: payload.customerName || 'Customer',
                    caseNumber: payload.caseNumber || '',
                    categoryName: payload.categoryName || 'General',
                },
                caseId: payload.caseId,
            });
        }

        if (payload.customerEmail) {
            await notificationService.send({
                channel: NotificationChannel.EMAIL,
                recipientId: payload.customerId!,
                recipientType: 'CUSTOMER',
                recipientEmail: payload.customerEmail,
                templateCode: 'CASE_ACK_EMAIL',
                variables: {
                    customerName: payload.customerName || 'Customer',
                    caseNumber: payload.caseNumber || '',
                    categoryName: payload.categoryName || 'General',
                    status: payload.status || 'NEW',
                },
                caseId: payload.caseId,
            });
        }
    } catch (error) {
        eventLogger.error(
            { error, caseNumber: payload.caseNumber },
            'Failed to send case:created notification'
        );
    }
});

notificationEventEmitter.on('case:resolved', async (payload: NotificationEventPayload) => {
    try {
        eventLogger.info(
            { caseNumber: payload.caseNumber },
            'Processing case:resolved notification'
        );

        if (payload.customerMobile) {
            await notificationService.send({
                channel: NotificationChannel.SMS,
                recipientId: payload.customerId!,
                recipientType: 'CUSTOMER',
                recipientMobile: payload.customerMobile,
                templateCode: 'CASE_RESOLVED_SMS',
                variables: {
                    customerName: payload.customerName || 'Customer',
                    caseNumber: payload.caseNumber || '',
                    resolutionSummary: payload.resolutionSummary || 'Your case has been resolved.',
                },
                caseId: payload.caseId,
            });
        }

        if (payload.customerEmail) {
            await notificationService.send({
                channel: NotificationChannel.EMAIL,
                recipientId: payload.customerId!,
                recipientType: 'CUSTOMER',
                recipientEmail: payload.customerEmail,
                templateCode: 'CASE_RESOLVED_EMAIL',
                variables: {
                    customerName: payload.customerName || 'Customer',
                    caseNumber: payload.caseNumber || '',
                    resolutionSummary: payload.resolutionSummary || 'Your case has been resolved.',
                    agentName: payload.agentName || 'Support Team',
                },
                caseId: payload.caseId,
            });
        }
    } catch (error) {
        eventLogger.error(
            { error, caseNumber: payload.caseNumber },
            'Failed to send case:resolved notification'
        );
    }
});

notificationEventEmitter.on('case:escalated', async (payload: NotificationEventPayload) => {
    try {
        eventLogger.info(
            { caseNumber: payload.caseNumber },
            'Processing case:escalated notification'
        );

        if (payload.groEmail) {
            await notificationService.send({
                channel: NotificationChannel.EMAIL,
                recipientId: payload.groId || 'gro',
                recipientType: 'STAFF',
                recipientEmail: payload.groEmail,
                templateCode: 'CASE_ESCALATED_INTERNAL',
                variables: {
                    caseNumber: payload.caseNumber || '',
                    customerName: payload.customerName || 'Customer',
                    escalationReason: payload.escalationReason || 'Escalated by agent',
                    priority: payload.priority || 'HIGH',
                    agentName: payload.agentName || 'Agent',
                },
                caseId: payload.caseId,
                priority: NotificationPriority.HIGH,
            });
        }

        if (payload.groEmail) {
            await notificationService.send({
                channel: NotificationChannel.EMAIL,
                recipientId: payload.groId || 'gro',
                recipientType: 'STAFF',
                recipientEmail: payload.groEmail,
                templateCode: 'CASE_ESCALATED_INTERNAL',
                variables: {
                    caseNumber: payload.caseNumber || '',
                    customerName: payload.customerName || 'Customer',
                    escalationReason: payload.escalationReason || 'Escalated by agent',
                    priority: payload.priority || 'HIGH',
                    agentName: payload.agentName || 'Agent',
                },
                caseId: payload.caseId,
                priority: NotificationPriority.HIGH,
            });
        }
    } catch (error) {
        eventLogger.error(
            { error, caseNumber: payload.caseNumber },
            'Failed to send case:escalated notification'
        );
    }
});

notificationEventEmitter.on('case:assigned', async (payload: NotificationEventPayload) => {
    try {
        eventLogger.info(
            { caseNumber: payload.caseNumber, agentId: payload.agentId },
            'Processing case:assigned notification'
        );

        // Send email to assigned agent
        if (payload.agentEmail) {
            // Use alias email for Reply-To (agent replies go to this inbox)
            const replyTo = env.notification.email.ses.replyEmail;

            await notificationService.send({
                channel: NotificationChannel.EMAIL,
                recipientId: payload.agentId!,
                recipientType: 'STAFF',
                recipientEmail: payload.agentEmail,
                templateCode: 'CASE_ASSIGNED_INTERNAL',
                variables: {
                    caseNumber: payload.caseNumber || '',
                    customerName: payload.customerName || 'Customer',
                    categoryName: payload.categoryName || 'General',
                    priority: payload.priority || 'MEDIUM',
                    channel: payload.channel || 'Web',
                    customerQuery: payload.customerQuery || 'No query provided',
                },
                caseId: payload.caseId,
                replyTo,
            });
        }

        // Send in-app notification
        if (payload.agentId) {
            await notificationService.sendInApp({
                userId: payload.agentId,
                type: 'ASSIGNMENT',
                title: 'New Case Assigned',
                message: `Case ${payload.caseNumber} has been assigned to you`,
                caseId: payload.caseId,
                priority: NotificationPriority.MEDIUM,
            });
        }
    } catch (error) {
        eventLogger.error(
            { error, caseNumber: payload.caseNumber },
            'Failed to send case:assigned notification'
        );
    }
});

notificationEventEmitter.on('sla:warning', async (payload: NotificationEventPayload) => {
    try {
        eventLogger.info(
            { caseNumber: payload.caseNumber, slaType: payload.slaType },
            'Processing sla:warning notification'
        );

        if (payload.agentEmail) {
            await notificationService.send({
                channel: NotificationChannel.EMAIL,
                recipientId: payload.agentId || 'agent',
                recipientType: 'STAFF',
                recipientEmail: payload.agentEmail,
                templateCode: 'SLA_WARNING_INTERNAL',
                variables: {
                    caseNumber: payload.caseNumber || '',
                    customerName: payload.customerName || 'Customer',
                    slaType: payload.slaType || 'RESOLUTION',
                    slaDeadline: payload.slaDeadline?.toISOString() || '',
                    agentName: payload.agentName || 'Agent',
                },
                caseId: payload.caseId,
                priority: NotificationPriority.HIGH,
            });
        }

        if (payload.agentId) {
            await notificationService.sendInApp({
                userId: payload.agentId,
                type: 'SLA_WARNING',
                title: 'SLA Warning',
                message: `Case ${payload.caseNumber} is approaching ${payload.slaType} SLA deadline`,
                caseId: payload.caseId,
                priority: NotificationPriority.HIGH,
            });
        }
    } catch (error) {
        eventLogger.error(
            { error, caseNumber: payload.caseNumber },
            'Failed to send sla:warning notification'
        );
    }
});

notificationEventEmitter.on('sla:breach', async (payload: NotificationEventPayload) => {
    try {
        eventLogger.info(
            { caseNumber: payload.caseNumber, slaType: payload.slaType },
            'Processing sla:breach notification'
        );

        if (payload.groEmail) {
            await notificationService.send({
                channel: NotificationChannel.EMAIL,
                recipientId: payload.groId || 'gro',
                recipientType: 'STAFF',
                recipientEmail: payload.groEmail,
                templateCode: 'SLA_BREACH_INTERNAL',
                variables: {
                    caseNumber: payload.caseNumber || '',
                    customerName: payload.customerName || 'Customer',
                    slaType: payload.slaType || 'RESOLUTION',
                    slaDeadline: payload.slaDeadline?.toISOString() || '',
                    agentName: payload.agentName || 'Unassigned',
                },
                caseId: payload.caseId,
                priority: NotificationPriority.CRITICAL,
            });
        }

        if (payload.groEmail) {
            await notificationService.send({
                channel: NotificationChannel.EMAIL,
                recipientId: payload.groId || 'gro',
                recipientType: 'STAFF',
                recipientEmail: payload.groEmail,
                templateCode: 'SLA_BREACH_INTERNAL',
                variables: {
                    caseNumber: payload.caseNumber || '',
                    customerName: payload.customerName || 'Customer',
                    slaType: payload.slaType || 'RESOLUTION',
                    slaDeadline: payload.slaDeadline?.toISOString() || '',
                    agentName: payload.agentName || 'Unassigned',
                },
                caseId: payload.caseId,
                priority: NotificationPriority.CRITICAL,
            });
        }

        if (payload.groId) {
            await notificationService.sendInApp({
                userId: payload.groId,
                type: 'SLA_BREACH',
                title: 'SLA Breach Alert',
                message: `Case ${payload.caseNumber} has breached ${payload.slaType} SLA`,
                caseId: payload.caseId,
                priority: NotificationPriority.CRITICAL,
            });
        }
    } catch (error) {
        eventLogger.error(
            { error, caseNumber: payload.caseNumber },
            'Failed to send sla:breach notification'
        );
    }
});

export function emitNotificationEvent(
    eventType: NotificationEventPayload['eventType'],
    payload: Omit<NotificationEventPayload, 'eventType'>
): void {
    eventLogger.debug({ eventType }, 'Emitting notification event');
    notificationEventEmitter.emit(eventType, { ...payload, eventType });
}
