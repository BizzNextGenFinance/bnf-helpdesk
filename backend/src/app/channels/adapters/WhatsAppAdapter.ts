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
 * WhatsApp Business API webhook payload structure
 * Reference: https://developers.facebook.com/docs/whatsapp/cloud-api/webhooks
 */
export interface WhatsAppWebhookPayload {
    object: 'whatsapp_business_account';
    entry: Array<{
        id: string;
        changes: Array<{
            value: {
                messaging_product: 'whatsapp';
                metadata: {
                    display_phone_number: string;
                    phone_number_id: string;
                };
                contacts?: Array<{
                    profile: { name: string };
                    wa_id: string;
                }>;
                messages?: Array<{
                    id: string;
                    from: string;
                    timestamp: string;
                    type:
                        | 'text'
                        | 'image'
                        | 'document'
                        | 'audio'
                        | 'video'
                        | 'sticker'
                        | 'location'
                        | 'contacts'
                        | 'interactive'
                        | 'button';
                    text?: { body: string };
                    image?: { id: string; mime_type: string; sha256: string; caption?: string };
                    document?: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        filename?: string;
                        caption?: string;
                    };
                }>;
                statuses?: Array<{
                    id: string;
                    status: 'sent' | 'delivered' | 'read' | 'failed';
                    timestamp: string;
                    recipient_id: string;
                }>;
            };
            field: 'messages';
        }>;
    }>;
}

/**
 * WhatsApp adapter configuration
 */
export interface WhatsAppAdapterConfig extends ChannelAdapterConfig {
    phoneNumberId?: string;
    businessAccountId?: string;
    accessToken?: string;
    verifyToken?: string;
    webhookSecret?: string;
}

/**
 * WhatsAppAdapter - PLACEHOLDER
 *
 * This adapter will handle WhatsApp Business API integration.
 * Currently a stub - implement when Meta WhatsApp Business is approved.
 *
 * Required for implementation:
 * 1. Meta WhatsApp Business Account approval
 * 2. Phone Number ID from Meta Business Suite
 * 3. Access Token (System User Token recommended)
 * 4. Verify Token for webhook verification
 * 5. Webhook Secret for payload signature verification
 *
 * Features to implement:
 * - Webhook verification (GET request from Meta)
 * - Webhook payload parsing (messages, status updates)
 * - Outbound message sending via Cloud API
 * - Template message support
 * - Media message handling
 * - Delivery receipts processing
 */
export class WhatsAppAdapter extends BaseAdapter {
    readonly channel = ChannelType.WHATSAPP;
    private phoneNumberId?: string;
    private accessToken?: string;
    private verifyToken?: string;

    constructor(config: WhatsAppAdapterConfig) {
        super(config);
        this.phoneNumberId = config.phoneNumberId;
        this.accessToken = config.accessToken;
        this.verifyToken = config.verifyToken;

        // Mark as not ready since this is a placeholder
        this.setReady(false);
    }

    /**
     * Parse WhatsApp webhook payload
     * TODO: Implement when WhatsApp Business is approved
     */
    parseInbound(rawPayload: unknown): UnifiedInboundMessage {
        logger.warn('WhatsAppAdapter.parseInbound called but not implemented');

        // Placeholder implementation
        const payload = rawPayload as WhatsAppWebhookPayload;
        const entry = payload.entry?.[0];
        const change = entry?.changes?.[0];
        const message = change?.value?.messages?.[0];
        const contact = change?.value?.contacts?.[0];

        if (!message) {
            throw new Error('Invalid WhatsApp webhook payload');
        }

        return {
            channel: ChannelType.WHATSAPP,
            sessionId: message.from,
            customerIdentifier: message.from,
            customerName: contact?.profile?.name,
            content: message.text?.body || '',
            messageType: this.mapWhatsAppMessageType(message.type),
            timestamp: new Date(parseInt(message.timestamp) * 1000),
            metadata: {
                externalMessageId: message.id,
                rawPayload: payload,
            },
        };
    }

    /**
     * Send message via WhatsApp Cloud API
     * TODO: Implement when WhatsApp Business is approved
     */
    async send(message: OutboundMessage): Promise<DeliveryResult> {
        logger.warn('WhatsAppAdapter.send called but not implemented');

        return this.createErrorResult(
            'WHATSAPP_NOT_IMPLEMENTED',
            'WhatsApp adapter is not yet implemented. Awaiting Meta Business approval.',
            false
        );

        // TODO: Implement actual sending
        // const response = await fetch(
        //     `https://graph.facebook.com/v17.0/${this.phoneNumberId}/messages`,
        //     {
        //         method: 'POST',
        //         headers: {
        //             'Authorization': `Bearer ${this.accessToken}`,
        //             'Content-Type': 'application/json',
        //         },
        //         body: JSON.stringify({
        //             messaging_product: 'whatsapp',
        //             to: message.recipientIdentifier,
        //             type: 'text',
        //             text: { body: message.content },
        //         }),
        //     }
        // );
    }

    /**
     * Verify WhatsApp webhook (Meta verification challenge)
     * TODO: Implement when WhatsApp Business is approved
     */
    verifyWebhook(request: Request): boolean {
        const mode = request.query['hub.mode'];
        const token = request.query['hub.verify_token'];
        const challenge = request.query['hub.challenge'];

        if (mode === 'subscribe' && token === this.verifyToken) {
            logger.info('WhatsApp webhook verified');
            return true;
        }

        logger.warn({ mode, token }, 'WhatsApp webhook verification failed');
        return false;
    }

    /**
     * Verify webhook payload signature
     * TODO: Implement when WhatsApp Business is approved
     */
    verifyPayloadSignature(request: Request): boolean {
        // const signature = request.headers['x-hub-signature-256'];
        // const payload = JSON.stringify(request.body);
        // const expectedSignature = crypto
        //     .createHmac('sha256', this.webhookSecret)
        //     .update(payload)
        //     .digest('hex');
        // return signature === `sha256=${expectedSignature}`;
        return false;
    }

    /**
     * Format content for WhatsApp (templates, etc.)
     */
    formatContent(content: string, type: MessageType): string {
        // WhatsApp has specific formatting rules
        // - Max 4096 characters for text messages
        // - Template messages have specific format
        return content.substring(0, 4096);
    }

    private mapWhatsAppMessageType(
        waType:
            | 'text'
            | 'image'
            | 'document'
            | 'audio'
            | 'video'
            | 'sticker'
            | 'location'
            | 'contacts'
            | 'interactive'
            | 'button'
    ): MessageType {
        switch (waType) {
            case 'image':
                return MessageType.IMAGE;
            case 'document':
                return MessageType.DOCUMENT;
            default:
                return MessageType.TEXT;
        }
    }
}

export const whatsAppAdapter = new WhatsAppAdapter({
    enabled: false, // Disabled until implemented
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN,
    verifyToken: process.env.WHATSAPP_VERIFY_TOKEN,
    webhookSecret: process.env.WHATSAPP_WEBHOOK_SECRET,
});
