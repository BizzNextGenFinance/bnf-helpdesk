import { Request } from 'express';
import { ChannelType, MessageType } from '../../models/enums';
import {
    IChannelAdapter,
    UnifiedInboundMessage,
    OutboundMessage,
    DeliveryResult,
    ChannelAdapterConfig,
} from '../interfaces';
import { BaseAdapter } from './BaseAdapter';
import logger from '../../common/logger';

/**
 * Email inbound webhook payload (e.g., from AWS SES, SendGrid, Mailgun)
 */
export interface EmailWebhookPayload {
    messageId: string;
    from: string;
    fromName?: string;
    to: string;
    subject: string;
    textBody?: string;
    htmlBody?: string;
    timestamp: string;
    attachments?: Array<{
        filename: string;
        contentType: string;
        size: number;
        url?: string;
    }>;
    headers?: Record<string, string>;
    inReplyTo?: string;
    references?: string[];
}

/**
 * Email adapter configuration
 */
export interface EmailAdapterConfig extends ChannelAdapterConfig {
    provider?: 'ses' | 'sendgrid' | 'smtp';
    fromEmail?: string;
    fromName?: string;
    replyToEmail?: string;
}

/**
 * EmailAdapter - PLACEHOLDER
 *
 * This adapter will handle email channel integration.
 * Currently a stub - implement when email ingestion is prioritized (Release 2).
 *
 * ⚠️  IMPORTANT: This adapter is NOT registered in init.ts for MVP.
 *     DO NOT register it until ChannelType.EMAIL is added to enums.ts
 *     Otherwise it will overwrite WebChatAdapter!
 *
 * When implementing email channel:
 * 1. Add ChannelType.EMAIL to backend/src/app/models/enums.ts
 * 2. Change the channel property below to ChannelType.EMAIL
 * 3. Register in init.ts: channelRouter.registerAdapter(emailAdapter)
 *
 * Features to implement:
 * - Inbound email processing via webhook (AWS SES, SendGrid, etc.)
 * - Email parsing (extract customer info, thread reference)
 * - Outbound email sending via AWS SES or SMTP
 * - HTML email templates
 * - Attachment handling
 * - Thread tracking (In-Reply-To, References headers)
 * - Auto-reply detection (avoid loops)
 */
export class EmailAdapter extends BaseAdapter {
    // TODO: Change to ChannelType.EMAIL when implementing email channel
    // Currently using WEB_CHAT as placeholder - DO NOT REGISTER THIS ADAPTER
    readonly channel = ChannelType.WEB_CHAT;
    private provider?: string;
    private fromEmail?: string;
    private fromName?: string;

    constructor(config: EmailAdapterConfig) {
        super(config);
        this.provider = config.provider;
        this.fromEmail = config.fromEmail;
        this.fromName = config.fromName;

        // Mark as not ready since this is a placeholder
        this.setReady(false);
    }

    /**
     * Parse email webhook payload
     * TODO: Implement when email channel is prioritized
     */
    parseInbound(rawPayload: unknown): UnifiedInboundMessage {
        logger.warn('EmailAdapter.parseInbound called but not implemented');

        const payload = rawPayload as EmailWebhookPayload;

        // Extract customer mobile from email body or use email as identifier
        const customerIdentifier = this.extractMobileFromEmail(payload) || payload.from;

        return {
            channel: ChannelType.WEB_CHAT, // Using WEB_CHAT as placeholder
            sessionId: payload.messageId,
            customerIdentifier,
            customerName: payload.fromName,
            content: payload.textBody || this.stripHtml(payload.htmlBody || ''),
            messageType: MessageType.TEXT,
            timestamp: new Date(payload.timestamp),
            metadata: {
                externalMessageId: payload.messageId,
                replyToMessageId: payload.inReplyTo,
                attachments: payload.attachments?.map((att) => ({
                    type: 'document' as const,
                    url: att.url,
                    fileName: att.filename,
                    mimeType: att.contentType,
                    sizeBytes: att.size,
                })),
                rawPayload: payload,
            },
        };
    }

    /**
     * Send email via configured provider
     * TODO: Implement when email channel is prioritized
     */
    async send(message: OutboundMessage): Promise<DeliveryResult> {
        logger.warn('EmailAdapter.send called but not implemented');

        return this.createErrorResult(
            'EMAIL_NOT_IMPLEMENTED',
            'Email adapter is not yet implemented. Scheduled for Release 2.',
            false
        );

        // TODO: Implement actual sending based on provider
        // switch (this.provider) {
        //     case 'ses':
        //         return this.sendViaSES(message);
        //     case 'sendgrid':
        //         return this.sendViaSendGrid(message);
        //     case 'smtp':
        //         return this.sendViaSMTP(message);
        //     default:
        //         return this.createErrorResult('UNKNOWN_PROVIDER', 'Email provider not configured', false);
        // }
    }

    /**
     * Verify email webhook signature
     * TODO: Implement based on provider (SES, SendGrid, etc.)
     */
    verifyWebhook(request: Request): boolean {
        // Different providers have different verification mechanisms
        // SES: SNS message signature verification
        // SendGrid: Event Webhook verification
        // Mailgun: Webhook signing
        return false;
    }

    /**
     * Format content for email (HTML templates, etc.)
     */
    formatContent(content: string, type: MessageType): string {
        // Convert to HTML email format
        // Apply email template
        return content;
    }

    /**
     * Check if email is an auto-reply to avoid loops
     */
    isAutoReply(payload: EmailWebhookPayload): boolean {
        const autoReplyHeaders = [
            'auto-submitted',
            'x-auto-response-suppress',
            'x-autoreply',
            'x-autorespond',
        ];

        if (payload.headers) {
            for (const header of autoReplyHeaders) {
                if (payload.headers[header]) {
                    return true;
                }
            }
        }

        // Check subject for common auto-reply patterns
        const subject = payload.subject?.toLowerCase() || '';
        const autoReplyPatterns = [
            'out of office',
            'automatic reply',
            'auto-reply',
            'autoresponder',
            'delivery status notification',
            'undeliverable',
        ];

        return autoReplyPatterns.some((pattern) => subject.includes(pattern));
    }

    /**
     * Extract thread ID from email headers for conversation tracking
     */
    extractThreadId(payload: EmailWebhookPayload): string | undefined {
        // Use In-Reply-To or first Reference as thread ID
        return payload.inReplyTo || payload.references?.[0];
    }

    private extractMobileFromEmail(payload: EmailWebhookPayload): string | undefined {
        // Try to extract mobile number from email body
        // Pattern: +91XXXXXXXXXX or 10 digit number
        const content = payload.textBody || payload.htmlBody || '';
        const mobilePattern = /(?:\+91|91)?[6-9]\d{9}/;
        const match = content.match(mobilePattern);
        return match ? match[0].replace(/^(\+91|91)/, '') : undefined;
    }

    private stripHtml(html: string): string {
        return html
            .replace(/<[^>]*>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }
}

export const emailAdapter = new EmailAdapter({
    enabled: false, // Disabled - out of scope for MVP
    provider: process.env.EMAIL_PROVIDER as 'ses' | 'sendgrid' | 'smtp' | undefined,
    fromEmail: process.env.EMAIL_FROM_ADDRESS,
    fromName: process.env.EMAIL_FROM_NAME || 'BNF Helpdesk',
});
