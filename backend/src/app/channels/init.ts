import { Server as SocketServer } from 'socket.io';
import { channelRouter } from './router';
import {
    webChatAdapter,
    internalAdapter,
    whatsAppAdapter,
    // emailAdapter - not registered, out of scope for MVP
} from './adapters';
import { initializeWebChatNamespace } from '../websocket/handlers/webChatHandler';
import logger from '../common/logger';

/**
 * Initialize the channel adapter layer
 *
 * This function should be called during server startup, after
 * the WebSocket server is initialized.
 *
 * @param io - Socket.io server instance
 */
export const initializeChannels = (io: SocketServer): void => {
    logger.info('Initializing channel adapters...');

    // Register WebChat adapter (customer-facing)
    channelRouter.registerAdapter(webChatAdapter);

    // Register Internal adapter (employee portal)
    channelRouter.registerAdapter(internalAdapter);

    // Register WhatsApp adapter (placeholder - awaiting Meta Business approval)
    channelRouter.registerAdapter(whatsAppAdapter);

    // NOTE: EmailAdapter is NOT registered - out of scope for MVP (Release 2)
    // When implementing email channel:
    // 1. Add ChannelType.EMAIL to enums.ts
    // 2. Update EmailAdapter to use ChannelType.EMAIL
    // 3. Then register: channelRouter.registerAdapter(emailAdapter);

    // Initialize WebChat WebSocket namespace
    initializeWebChatNamespace(io);

    // Mark router as initialized
    channelRouter.markInitialized();

    // Log status
    const status = channelRouter.getStatus();
    logger.info({ status }, 'Channel adapters initialized');

    // Log which channels are ready
    const readyChannels = Object.entries(status)
        .filter(([, s]) => s.ready)
        .map(([channel]) => channel);

    const notReadyChannels = Object.entries(status)
        .filter(([, s]) => s.registered && !s.ready)
        .map(([channel]) => channel);

    if (readyChannels.length > 0) {
        logger.info({ channels: readyChannels }, 'Ready channels');
    }

    if (notReadyChannels.length > 0) {
        logger.info(
            { channels: notReadyChannels },
            'Registered but not ready channels (placeholders)'
        );
    }
};

/**
 * Get channel status for health check endpoint
 */
export const getChannelStatus = (): Record<string, { registered: boolean; ready: boolean }> => {
    return channelRouter.getStatus();
};
