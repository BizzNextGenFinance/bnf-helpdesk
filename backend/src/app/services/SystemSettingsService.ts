/**
 * System Settings Service
 *
 * Manages runtime system configuration stored in the database.
 * Settings can be changed without server restart.
 */

import { systemSettingRepository } from '../repositories';
import { redis } from '../connections/redis';
import logger from '../common/logger';

// Cache TTL in seconds (5 minutes)
const CACHE_TTL = 300;
const CACHE_PREFIX = 'system_setting:';

export interface AISettings {
    aiEnabled: boolean;
    aiHandoverThreshold: number;
    aiMaxConversationTurns: number;
}

class SystemSettingsService {
    /**
     * Get a setting value with caching
     */
    async getValue<T>(key: string): Promise<T | null> {
        // Try cache first
        try {
            const cached = await redis.get(`${CACHE_PREFIX}${key}`);
            if (cached !== null) {
                return JSON.parse(cached) as T;
            }
        } catch (error) {
            logger.warn({ error, key }, 'Failed to read setting from cache');
        }

        // Get from database
        const value = await systemSettingRepository.getValue(key);

        // Cache the result
        if (value !== null) {
            try {
                await redis.setex(`${CACHE_PREFIX}${key}`, CACHE_TTL, JSON.stringify(value));
            } catch (error) {
                logger.warn({ error, key }, 'Failed to cache setting');
            }
        }

        return value as T | null;
    }

    /**
     * Set a setting value and invalidate cache
     */
    async setValue(key: string, value: string | number | boolean | object): Promise<void> {
        await systemSettingRepository.setValue(key, value);

        // Invalidate cache
        try {
            await redis.del(`${CACHE_PREFIX}${key}`);
        } catch (error) {
            logger.warn({ error, key }, 'Failed to invalidate setting cache');
        }

        logger.info({ key, value }, 'System setting updated');
    }

    /**
     * Check if AI is globally enabled
     */
    async isAIEnabled(): Promise<boolean> {
        const enabled = await this.getValue<boolean>('AI_ENABLED');
        return enabled !== false; // Default to true if not set
    }

    /**
     * Toggle AI enabled/disabled
     */
    async setAIEnabled(enabled: boolean): Promise<void> {
        await this.setValue('AI_ENABLED', enabled);
        logger.info({ enabled }, 'AI enabled state changed');
    }

    /**
     * Get all AI-related settings
     */
    async getAISettings(): Promise<AISettings> {
        const [aiEnabled, aiHandoverThreshold, aiMaxConversationTurns] = await Promise.all([
            this.getValue<boolean>('AI_ENABLED'),
            this.getValue<number>('AI_HANDOVER_THRESHOLD'),
            this.getValue<number>('AI_MAX_CONVERSATION_TURNS'),
        ]);

        return {
            aiEnabled: aiEnabled !== false, // Default true
            aiHandoverThreshold: aiHandoverThreshold ?? 0.6,
            aiMaxConversationTurns: aiMaxConversationTurns ?? 10,
        };
    }

    /**
     * Get multiple settings at once
     */
    async getMultiple(keys: string[]): Promise<Record<string, unknown>> {
        const result: Record<string, unknown> = {};

        await Promise.all(
            keys.map(async (key) => {
                result[key] = await this.getValue(key);
            })
        );

        return result;
    }

    /**
     * Invalidate cache for a specific key
     */
    async invalidateCache(key: string): Promise<void> {
        try {
            await redis.del(`${CACHE_PREFIX}${key}`);
        } catch (error) {
            logger.warn({ error, key }, 'Failed to invalidate setting cache');
        }
    }

    /**
     * Invalidate all settings cache
     */
    async invalidateAllCache(): Promise<void> {
        try {
            const keys = await redis.keys(`${CACHE_PREFIX}*`);
            if (keys.length > 0) {
                await redis.del(...keys);
            }
        } catch (error) {
            logger.warn({ error }, 'Failed to invalidate all settings cache');
        }
    }
}

export const systemSettingsService = new SystemSettingsService();
