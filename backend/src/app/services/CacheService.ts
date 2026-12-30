/**
 * CacheService - Centralized cache operations
 * Handles all Redis cache get/set/invalidate operations
 */

import { redis } from '../connections/redis';
import { CacheKeys, CacheTTL } from '../common/cacheKeys';
import logger from '../common/logger';

class CacheService {
    /**
     * Get value from cache
     */
    async get<T>(key: string): Promise<T | null> {
        try {
            const cached = await redis.get(key);
            if (cached) {
                return JSON.parse(cached) as T;
            }
            return null;
        } catch (error) {
            logger.warn({ error, key }, 'Failed to get from cache');
            return null;
        }
    }

    /**
     * Set value in cache with TTL
     */
    async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
        try {
            await redis.setex(key, ttlSeconds, JSON.stringify(value));
        } catch (error) {
            logger.warn({ error, key }, 'Failed to set cache');
        }
    }

    /**
     * Delete specific key from cache
     */
    async del(key: string): Promise<void> {
        try {
            await redis.del(key);
        } catch (error) {
            logger.warn({ error, key }, 'Failed to delete from cache');
        }
    }

    /**
     * Delete all keys matching a pattern
     */
    async delByPattern(pattern: string): Promise<void> {
        try {
            const keys = await redis.keys(pattern);
            if (keys.length > 0) {
                await redis.del(...keys);
                logger.debug({ pattern, count: keys.length }, 'Cache keys deleted by pattern');
            }
        } catch (error) {
            logger.warn({ error, pattern }, 'Failed to delete cache by pattern');
        }
    }

    // ─── Domain-Specific Cache Methods ───────────────────────────────────────────

    /**
     * Get available agents for a category from cache
     */
    async getAvailableAgents<T>(categoryId: string): Promise<T | null> {
        const key = `${CacheKeys.AVAILABLE_AGENTS}:${categoryId}`;
        return this.get<T>(key);
    }

    /**
     * Set available agents for a category in cache
     */
    async setAvailableAgents(categoryId: string, agents: unknown): Promise<void> {
        const key = `${CacheKeys.AVAILABLE_AGENTS}:${categoryId}`;
        await this.set(key, agents, CacheTTL.AVAILABLE_AGENTS);
        logger.debug({ categoryId }, 'Available agents cached');
    }

    /**
     * Invalidate available agents cache
     * @param categoryId - If provided, only invalidate for this category. Otherwise invalidate all.
     */
    async invalidateAvailableAgents(categoryId?: string): Promise<void> {
        if (categoryId) {
            await this.del(`${CacheKeys.AVAILABLE_AGENTS}:${categoryId}`);
            logger.debug({ categoryId }, 'Available agents cache invalidated for category');
        } else {
            await this.delByPattern(`${CacheKeys.AVAILABLE_AGENTS}:*`);
            logger.debug('All available agents cache invalidated');
        }
    }
}

export const cacheService = new CacheService();
