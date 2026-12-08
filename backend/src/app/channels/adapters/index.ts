export { BaseAdapter } from './BaseAdapter';

export { WebChatAdapter, webChatAdapter } from './WebChatAdapter';
export type {
    WebChatInboundPayload,
    WebChatSession,
    WebChatClientEvents,
    WebChatServerEvents,
    WebChatMessageEvent,
    WebChatHistoryResponse,
    WebChatSocketData,
    AttachmentPreview,
} from './WebChatAdapter';

export { InternalAdapter, internalAdapter } from './InternalAdapter';
export type { InternalInboundPayload } from './InternalAdapter';

export { WhatsAppAdapter, whatsAppAdapter } from './WhatsAppAdapter';
export type { WhatsAppWebhookPayload, WhatsAppAdapterConfig } from './WhatsAppAdapter';

export { EmailAdapter, emailAdapter } from './EmailAdapter';
export type { EmailWebhookPayload, EmailAdapterConfig } from './EmailAdapter';
