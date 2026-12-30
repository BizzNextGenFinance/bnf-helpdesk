/**
 * Centralized cache key definitions for Redis
 * All cache keys should be defined here to avoid duplication and ensure consistency
 */

export const CacheKeys = {
    // Category-related
    AVAILABLE_AGENTS: 'category:available_agents',

    // Analytics
    EXECUTIVE_ANALYTICS: 'executive_analytics',
    COMPLAINT_PATTERNS: 'complaint_patterns',

    // Session
    SESSION_PREFIX: 'session',
} as const;

export const CacheTTL = {
    AVAILABLE_AGENTS: 10 * 60, // 10 minutes
    EXECUTIVE_ANALYTICS: 5 * 60, // 5 minutes
    COMPLAINT_PATTERNS: 30 * 60, // 30 minutes
} as const;
