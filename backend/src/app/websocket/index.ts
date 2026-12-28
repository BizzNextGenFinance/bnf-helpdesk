import { Server as HttpServer } from 'http';
import { Server as SocketServer } from 'socket.io';
import { env } from '../common/config';
import logger from '../common/logger';
import { socketAuthMiddleware } from './middleware/socketAuth';
import { Socket } from 'socket.io';
import {
    ServerToClientEvents,
    ClientToServerEvents,
    InterServerEvents,
    SocketData,
    PRESENCE_TIMEOUT_MS,
} from './types';
import { socketService } from '../services/SocketService';
import {
    registerChatHandlers,
    registerQueueHandlers,
    joinUserQueues,
    registerPresenceHandlers,
    registerCaseHandlers,
    registerDocumentHandlers,
    handleUserConnect,
    handleUserDisconnect,
} from './handlers';
import { agentPresenceRepository } from '../repositories';

export type TypedSocketServer = SocketServer<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
>;

let io: TypedSocketServer | null = null;
let presenceCleanupInterval: NodeJS.Timeout | null = null;

export const initializeWebSocket = (httpServer: HttpServer): TypedSocketServer => {
    // Allow all origins for the embeddable chat widget
    // The webchat namespace is customer-facing and designed to be embedded on any website
    const corsOrigin =
        process.env.WIDGET_ALLOW_ALL_ORIGINS === 'true'
            ? true // Allow all origins
            : env.isDevelopment
              ? [
                    'http://localhost:5173',
                    'http://localhost:5174',
                    'http://localhost:5175',
                    'http://localhost:8080',
                    'http://127.0.0.1:5173',
                    'http://127.0.0.1:5174',
                    'http://127.0.0.1:5175',
                    'http://127.0.0.1:8080',
                ]
              : process.env.ALLOWED_ORIGINS?.split(',') || [];

    io = new SocketServer<
        ClientToServerEvents,
        ServerToClientEvents,
        InterServerEvents,
        SocketData
    >(httpServer, {
        cors: {
            origin: corsOrigin,
            methods: ['GET', 'POST'],
            credentials: true,
        },
        pingTimeout: 60000,
        pingInterval: 25000,
        transports: ['websocket', 'polling'],
        maxHttpBufferSize: 10e6, // 10MB to handle base64-encoded attachments (5MB file = ~6.6MB base64)
    });

    socketService.initialize(io);

    io.use(socketAuthMiddleware);

    io.on('connection', async (socket) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const typedSocket = socket as Socket<any, any, any, SocketData>;

        logger.info(
            { socketId: socket.id, userId: typedSocket.data.user?.id },
            'WebSocket client connected'
        );

        // Register handlers FIRST (synchronous) before any async work
        // This ensures handlers are ready before client sends events
        registerChatHandlers(typedSocket);
        registerQueueHandlers(typedSocket);
        registerPresenceHandlers(typedSocket);
        registerCaseHandlers(typedSocket);
        registerDocumentHandlers(typedSocket);

        // Then do async setup work
        await handleUserConnect(typedSocket);
        await joinUserQueues(typedSocket);

        socket.on('disconnect', async (reason) => {
            logger.info(
                { socketId: socket.id, userId: typedSocket.data.user?.id, reason },
                'WebSocket client disconnected'
            );
            await handleUserDisconnect(typedSocket);
        });

        socket.on('error', (error) => {
            logger.error(
                { socketId: socket.id, userId: typedSocket.data.user?.id, error },
                'WebSocket error'
            );
        });
    });

    startPresenceCleanup();

    logger.info('WebSocket server initialized');

    return io;
};

const startPresenceCleanup = (): void => {
    presenceCleanupInterval = setInterval(async () => {
        try {
            const marked = await agentPresenceRepository.markStaleAsOffline(PRESENCE_TIMEOUT_MS);
            if (marked > 0) {
                logger.info({ count: marked }, 'Marked stale connections as offline');
            }
        } catch (error) {
            logger.error({ error }, 'Error in presence cleanup');
        }
    }, PRESENCE_TIMEOUT_MS / 2);

    logger.info('Presence cleanup interval started');
};

export const shutdownWebSocket = async (): Promise<void> => {
    if (presenceCleanupInterval) {
        clearInterval(presenceCleanupInterval);
        presenceCleanupInterval = null;
    }

    if (io) {
        await new Promise<void>((resolve) => {
            io!.close(() => {
                logger.info('WebSocket server closed');
                resolve();
            });
        });
        io = null;
    }
};

export const getIO = (): TypedSocketServer | null => {
    return io;
};

export { socketService };
