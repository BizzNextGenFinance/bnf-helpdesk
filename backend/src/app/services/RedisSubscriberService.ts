/**
 * Redis Subscriber Service
 *
 * Subscribes to Redis Pub/Sub channels for document status updates
 * from AI-Engine worker. Uses pattern subscription to catch all
 * document status channels.
 */

import Redis from 'ioredis';
import { env } from '../common/config';
import logger from '../common/logger';
import { DocumentStatusPayload } from '../types/document.types';

const DOCUMENT_STATUS_PATTERN = 'knowledge:document:status:*';

type StatusCallback = (payload: DocumentStatusPayload) => Promise<void>;

class RedisSubscriberService {
    private subscriber: Redis | null = null;
    private statusCallback: StatusCallback | null = null;
    private isInitialized = false;

    /**
     * Initialize subscriber and start listening.
     * Called once at app startup after Socket.io is ready.
     */
    async initialize(): Promise<void> {
        if (this.isInitialized) {
            logger.warn('RedisSubscriberService already initialized');
            return;
        }

        try {
            this.subscriber = new Redis({
                host: env.redis.host,
                port: env.redis.port,
                password: env.redis.password,
                maxRetriesPerRequest: 3,
                retryStrategy: (times: number) => {
                    if (times > 3) {
                        logger.error('Redis subscriber connection failed after 3 retries');
                        return null;
                    }
                    return Math.min(times * 200, 2000);
                },
            });

            this.subscriber.on('error', (error) => {
                logger.error({ error }, 'Redis subscriber error');
            });

            await this.subscriber.psubscribe(DOCUMENT_STATUS_PATTERN);

            this.subscriber.on('pmessage', async (_pattern, channel, message) => {
                await this.handleMessage(channel, message);
            });

            this.isInitialized = true;
            logger.info('Redis subscriber initialized for document status');
        } catch (error) {
            logger.error({ error }, 'Failed to initialize Redis subscriber');
            throw error;
        }
    }

    /**
     * Register callback for document status updates.
     */
    onDocumentStatus(callback: StatusCallback): void {
        this.statusCallback = callback;
    }

    /**
     * Handle incoming pub/sub message.
     */
    private async handleMessage(channel: string, message: string): Promise<void> {
        try {
            const payload = JSON.parse(message) as DocumentStatusPayload;

            logger.debug(
                { channel, documentId: payload.document_id, status: payload.status },
                'Received document status message'
            );

            if (this.statusCallback) {
                await this.statusCallback(payload);
            }
        } catch (error) {
            logger.error({ error, channel, message }, 'Error processing status message');
        }
    }

    /**
     * Close subscriber connection.
     * Called on app shutdown.
     */
    async close(): Promise<void> {
        if (!this.subscriber) return;

        try {
            await this.subscriber.punsubscribe(DOCUMENT_STATUS_PATTERN);
            await this.subscriber.quit();
            this.subscriber = null;
            this.isInitialized = false;
            logger.info('Redis subscriber closed');
        } catch (error) {
            logger.error({ error }, 'Error closing Redis subscriber');
        }
    }
}

export const redisSubscriberService = new RedisSubscriberService();
