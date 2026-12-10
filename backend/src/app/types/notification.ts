/**
 * Notification Types and Interfaces
 * Defines contracts for the notification system (SMS, Email, In-App)
 */

import { NotificationChannel, NotificationStatus, NotificationPriority } from '../models/enums';

// Re-export enums for convenience
export { NotificationChannel, NotificationStatus, NotificationPriority };

// SMS Payload
export interface SmsPayload {
    to: string;
    message: string;
    templateId?: string;
    dltTemplateId?: string;
}

// Email Payload
export interface EmailPayload {
    to: string;
    subject: string;
    body: string;
    htmlBody?: string;
    replyTo?: string;
    attachments?: EmailAttachment[];
    inReplyTo?: string;
    references?: string;
    messageId?: string;
}

export interface EmailAttachment {
    filename: string;
    content: Buffer | string;
    contentType: string;
}

// Provider Result
export interface NotificationResult {
    success: boolean;
    messageId?: string;
    externalId?: string;
    error?: string;
    errorCode?: string;
    timestamp: Date;
}

// Send Notification DTOs
export interface SendSmsDto {
    recipientId: string;
    recipientType: 'CUSTOMER' | 'STAFF';
    mobile: string;
    templateCode: string;
    variables: Record<string, string>;
    caseId?: string;
    priority?: NotificationPriority;
}

export interface SendEmailDto {
    recipientId: string;
    recipientType: 'CUSTOMER' | 'STAFF';
    email: string;
    templateCode: string;
    variables: Record<string, string>;
    caseId?: string;
    priority?: NotificationPriority;
    attachments?: EmailAttachment[];
    replyTo?: string;
    inReplyTo?: string;
    references?: string;
    messageId?: string;
}

export interface SendInAppDto {
    userId: string;
    type: string;
    title: string;
    message: string;
    caseId?: string;
    linkUrl?: string;
    priority?: NotificationPriority;
}

export interface SendNotificationDto {
    channel: NotificationChannel;
    recipientId: string;
    recipientType: 'CUSTOMER' | 'STAFF';
    recipientEmail?: string;
    recipientMobile?: string;
    templateCode?: string;
    variables?: Record<string, string>;
    subject?: string;
    body?: string;
    caseId?: string;
    priority?: NotificationPriority;
    metadata?: Record<string, unknown>;
    replyTo?: string;
    inReplyTo?: string;
    references?: string;
    messageId?: string;
    attachments?: EmailAttachment[];
}

export interface BulkNotificationDto {
    notifications: SendNotificationDto[];
}

// Queue Job Types
export interface NotificationJobData {
    notificationId: string;
    channel: NotificationChannel;
    payload: SmsPayload | EmailPayload;
    attempt: number;
    metadata?: Record<string, unknown>;
}

export type NotificationJobType = 'SMS' | 'EMAIL';

export interface NotificationQueueJob {
    type: NotificationJobType;
    data: NotificationJobData;
}

// Template Types
export interface TemplateVariable {
    name: string;
    required: boolean;
    defaultValue?: string;
}

export interface RenderedTemplate {
    subject: string | null;
    body: string;
    htmlBody?: string;
}

// Notification History
export interface NotificationHistoryItem {
    id: string;
    channel: NotificationChannel;
    status: NotificationStatus;
    recipientType: 'CUSTOMER' | 'STAFF';
    recipientEmail: string | null;
    recipientMobile: string | null;
    subject: string | null;
    body: string;
    sentAt: Date | null;
    deliveredAt: Date | null;
    failedAt: Date | null;
    failureReason: string | null;
    attempts: number;
    createdAt: Date;
}

// Provider Interfaces
export interface ISmsProvider {
    readonly name: string;
    send(payload: SmsPayload): Promise<NotificationResult>;
    getBalance?(): Promise<number>;
    checkHealth(): Promise<boolean>;
}

export interface IEmailProvider {
    readonly name: string;
    send(payload: EmailPayload): Promise<NotificationResult>;
    checkHealth(): Promise<boolean>;
}

// Event Types for Automatic Notifications
export type NotificationEventType =
    | 'case:created'
    | 'case:resolved'
    | 'case:escalated'
    | 'case:assigned'
    | 'case:status_changed'
    | 'case:customer_message'
    | 'sla:warning'
    | 'sla:breach';

export interface NotificationEventPayload {
    eventType: NotificationEventType;
    caseId?: string;
    caseNumber?: string;
    customerId?: string;
    customerName?: string;
    customerMobile?: string;
    customerEmail?: string;
    customerQuery?: string;
    customerMessage?: string;
    agentId?: string;
    agentName?: string;
    agentEmail?: string;
    groId?: string;
    groEmail?: string;
    categoryName?: string;
    status?: string;
    priority?: string;
    channel?: string;
    slaType?: string;
    slaDeadline?: Date;
    resolutionSummary?: string;
    escalationReason?: string;
    emailThreadId?: string;
    metadata?: Record<string, unknown>;
    attachments?: EmailAttachment[];
}

// Service Response Types
export interface NotificationServiceResponse {
    notificationId: string;
    channel: NotificationChannel;
    status: NotificationStatus;
    queued: boolean;
}

export interface BulkNotificationResponse {
    successful: NotificationServiceResponse[];
    failed: Array<{
        index: number;
        error: string;
        errorCode?: string;
    }>;
}

// Health Status
export interface NotificationHealthStatus {
    sms: {
        enabled: boolean;
        provider: string;
        healthy: boolean;
        balance?: number;
    };
    email: {
        enabled: boolean;
        provider: string;
        healthy: boolean;
    };
    queue: {
        connected: boolean;
        pending: number;
        failed: number;
    };
}
