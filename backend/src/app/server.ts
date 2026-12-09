import express, { Express } from 'express';
import { createServer, Server as HttpServer } from 'http';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';

import { env } from './common/config';
import logger from './common/logger';
import { connectDatabase, disconnectDatabase } from './connections/database';
import { connectRedis, disconnectRedis } from './connections/redis';
import { corsMiddleware, requestLogger, errorHandler, notFoundHandler } from './api/middlewares';
import routes from './api/routes';
import { initializeWebSocket, shutdownWebSocket } from './websocket';
import { redisSubscriberService } from './services/RedisSubscriberService';
import { documentStatusHandler } from './services/DocumentStatusHandler';
import { initializeChannels } from './channels';
import { startNotificationWorker, stopNotificationWorker } from './queues';
import { emailIngestionService } from './services/EmailIngestionService';
import { startEmailHandoverWorker, stopEmailHandoverWorker } from './queues/emailHandoverWorker';
import './events/notificationEvents'; // Initialize notification event listeners

const createApp = (): Express => {
    const app = express();

    app.set('trust proxy', 1);
    app.use(helmet());
    app.use(corsMiddleware);
    app.use(compression());
    app.use(express.json({ limit: '10mb' }));
    app.use(express.urlencoded({ extended: true, limit: '10mb' }));
    app.use(cookieParser());
    app.use(requestLogger);

    const limiter = rateLimit({
        windowMs: env.rateLimit.windowMs,
        max: env.rateLimit.maxRequests,
        standardHeaders: true,
        legacyHeaders: false,
        message: {
            success: false,
            error: 'Too many requests. Please try again later.',
            code: 'AE-429',
        },
        skip: (req) => ['/health', '/live', '/ready'].includes(req.path),
    });
    app.use(limiter);

    app.use(routes);
    app.use(notFoundHandler);
    app.use(errorHandler);

    return app;
};

const startServer = async (): Promise<void> => {
    try {
        await connectDatabase();
        logger.info('Database connected');

        try {
            await connectRedis();
            logger.info('Redis connected');

            // Start notification worker (requires Redis)
            startNotificationWorker();
            logger.info('Notification worker started');
        } catch {
            logger.warn('Redis not available - running without cache/queue support');
        }

        const app = createApp();
        const httpServer: HttpServer = createServer(app);

        const io = initializeWebSocket(httpServer);
        logger.info('WebSocket server initialized');

        // Initialize channel adapters (must be after WebSocket)
        initializeChannels(io);
        logger.info('Channel adapters initialized');

        // Initialize Redis subscriber for document status updates
        try {
            redisSubscriberService.onDocumentStatus(
                documentStatusHandler.handleStatusUpdate.bind(documentStatusHandler)
            );
            await redisSubscriberService.initialize();
            logger.info('Document status subscriber initialized');
        } catch {
            logger.warn('Redis subscriber not available - document status updates disabled');
        }

        // Start email ingestion polling (for agent email replies)
        if (emailIngestionService.isConfigured()) {
            emailIngestionService.startPolling();
            logger.info('Email ingestion polling started');
        } else {
            logger.info('Email ingestion not configured - polling disabled');
        }

        // Start email handover inactivity worker (8-hour timer for LLM reactivation)
        startEmailHandoverWorker();
        logger.info('Email handover inactivity worker started');

        httpServer.listen(env.port, () => {
            logger.info(`Server running on port ${env.port} in ${env.nodeEnv} mode`);
            logger.info(`Health check: http://localhost:${env.port}/health`);
            logger.info(`API: http://localhost:${env.port}/api/${env.apiVersion}`);
            logger.info(`WebSocket: ws://localhost:${env.port}`);
        });

        const gracefulShutdown = async (signal: string): Promise<void> => {
            logger.info(`${signal} received. Starting graceful shutdown...`);

            httpServer.close(async () => {
                logger.info('HTTP server closed');

                try {
                    await shutdownWebSocket();
                    logger.info('WebSocket server closed');

                    await stopNotificationWorker();
                    logger.info('Notification worker stopped');

                    emailIngestionService.stopPolling();
                    logger.info('Email ingestion polling stopped');

                    stopEmailHandoverWorker();
                    logger.info('Email handover worker stopped');

                    await redisSubscriberService.close();
                    logger.info('Redis subscriber closed');

                    await disconnectDatabase();
                    await disconnectRedis();
                    logger.info('All connections closed. Exiting...');
                    process.exit(0);
                } catch (error) {
                    logger.error({ error }, 'Error during shutdown');
                    process.exit(1);
                }
            });

            setTimeout(() => {
                logger.error('Graceful shutdown timed out. Force exiting...');
                process.exit(1);
            }, 30000);
        };

        process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
        process.on('SIGINT', () => gracefulShutdown('SIGINT'));

        process.on('unhandledRejection', (reason, promise) => {
            logger.error({ reason, promise }, 'Unhandled Rejection');
        });

        process.on('uncaughtException', (error) => {
            logger.fatal({ error }, 'Uncaught Exception');
            process.exit(1);
        });
    } catch (error) {
        logger.fatal({ error }, 'Failed to start server');
        process.exit(1);
    }
};

startServer();
