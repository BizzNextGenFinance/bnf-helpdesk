import Redis from 'ioredis';
import { env } from '../common/config';
import logger from '../common/logger';

const redisLogger = logger.child({ context: 'redis' });

const redisOptions = {
    host: env.redis.host,
    port: env.redis.port,
    password: env.redis.password,
    maxRetriesPerRequest: 3,
    retryStrategy: (times: number) => {
        if (times > 3) {
            redisLogger.error('Redis connection failed after 3 retries');
            return null;
        }
        return Math.min(times * 200, 2000);
    },
};

export const redis = new Redis(redisOptions);

redis.on('connect', () => {
    redisLogger.info('Redis connection established');
});

redis.on('error', (error) => {
    redisLogger.error({ error }, 'Redis connection error');
});

redis.on('close', () => {
    redisLogger.warn('Redis connection closed');
});

export const connectRedis = async (): Promise<void> => {
    try {
        await redis.ping();
        redisLogger.info('Redis ping successful');
    } catch (error) {
        redisLogger.error({ error }, 'Unable to connect to Redis');
        throw error;
    }
};

export const disconnectRedis = async (): Promise<void> => {
    try {
        await redis.quit();
        redisLogger.info('Redis connection closed gracefully');
    } catch (error) {
        redisLogger.error({ error }, 'Error closing Redis connection');
        throw error;
    }
};

export const isRedisConnected = (): boolean => {
    return redis.status === 'ready';
};

export { redis as redisClient };
