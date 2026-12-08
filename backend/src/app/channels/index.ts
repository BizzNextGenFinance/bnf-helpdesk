/**
 * Channel Adapter Layer
 *
 * This module provides a unified interface for multi-channel communication.
 * All customer-facing channels (WhatsApp, WebChat, Email) and internal channels
 * (Employee Portal) are abstracted behind the IChannelAdapter interface.
 *
 * Usage:
 *   import { channelRouter, webChatAdapter, internalAdapter } from './channels';
 *
 *   // Register adapters
 *   channelRouter.registerAdapter(webChatAdapter);
 *   channelRouter.registerAdapter(internalAdapter);
 *
 *   // Send a message (router picks the right adapter)
 *   await channelRouter.routeOutbound({
 *     channel: ChannelType.WEB_CHAT,
 *     conversationId: '...',
 *     content: 'Hello!',
 *     ...
 *   });
 */

// Interfaces
export type {
    IChannelAdapter,
    UnifiedInboundMessage,
    InboundMessageMetadata,
    InboundAttachment,
    OutboundMessage,
    OutboundMessageMetadata,
    OutboundAttachment,
    DeliveryResult,
    ChannelAdapterConfig,
    ChannelWebSocketEvent,
} from './interfaces';

// Router
export { channelRouter } from './router';

// Adapters
export {
    BaseAdapter,
    WebChatAdapter,
    webChatAdapter,
    InternalAdapter,
    internalAdapter,
    WhatsAppAdapter,
    whatsAppAdapter,
    EmailAdapter,
    emailAdapter,
} from './adapters';

// Adapter-specific types
export type {
    WebChatInboundPayload,
    WebChatSession,
    WebChatClientEvents,
    WebChatServerEvents,
    WebChatMessageEvent,
    WebChatHistoryResponse,
    WebChatSocketData,
    AttachmentPreview,
    InternalInboundPayload,
    WhatsAppWebhookPayload,
    WhatsAppAdapterConfig,
    EmailWebhookPayload,
    EmailAdapterConfig,
} from './adapters';

// Services
export {
    conversationChannelService,
    type InboundProcessResult,
    type SendMessageOptions,
} from './services';

// Initialization
export { initializeChannels, getChannelStatus } from './init';
