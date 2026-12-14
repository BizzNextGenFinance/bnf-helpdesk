import { Op } from 'sequelize';
import { Case, Message, Category } from '../models';
import { CaseStatus, SenderType } from '../models/enums';
import { redis } from '../connections/redis';
import { env } from '../common/config';
import logger from '../common/logger';

const CACHE_KEY = 'complaint_patterns';
const CACHE_TTL_SECONDS = 30 * 60; // 30 minutes

export interface ComplaintInput {
    case_id: string;
    case_number: string;
    category_code: string;
    category_name: string;
    customer_message: string;
    created_at: string;
    priority: string;
}

export interface DetectedPattern {
    id: string;
    title: string;
    summary: string;
    severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
    caseCount: number;
    categoryCode: string;
    categoryName: string;
    keywords: string[];
    sampleCaseIds: string[];
    sampleCaseNumbers: string[];
    timeRange: string;
    suggestedTeam: string;
    suggestedAction: string;
    trend: 'RISING' | 'STABLE' | 'FALLING';
}

export interface PatternAnalysisResult {
    patterns: DetectedPattern[];
    totalComplaintsAnalyzed: number;
    generatedAt: string;
    nextRefreshAt: string;
    analysisDurationMs: number;
    fromCache: boolean;
}

class AnalyticsService {
    private aiEngineUrl: string;

    constructor() {
        this.aiEngineUrl = env.ai.engineUrl;
    }

    async getComplaintPatterns(forceRefresh = false): Promise<PatternAnalysisResult> {
        // Check cache first (unless force refresh)
        if (!forceRefresh) {
            const cached = await this.getFromCache();
            if (cached) {
                logger.info('Returning cached complaint patterns');
                return { ...cached, fromCache: true };
            }
        }

        // Generate fresh analysis
        logger.info('Generating fresh complaint pattern analysis');
        const result = await this.analyzePatterns();

        // Cache the result
        await this.saveToCache(result);

        return { ...result, fromCache: false };
    }

    private async getFromCache(): Promise<PatternAnalysisResult | null> {
        try {
            const cached = await redis.get(CACHE_KEY);
            if (cached) {
                return JSON.parse(cached);
            }
        } catch (error) {
            logger.warn({ error }, 'Failed to read from cache');
        }
        return null;
    }

    private async saveToCache(result: PatternAnalysisResult): Promise<void> {
        try {
            await redis.setex(CACHE_KEY, CACHE_TTL_SECONDS, JSON.stringify(result));
            logger.info('Complaint patterns cached successfully');
        } catch (error) {
            logger.warn({ error }, 'Failed to save to cache');
        }
    }

    async invalidateCache(): Promise<void> {
        try {
            await redis.del(CACHE_KEY);
            logger.info('Complaint patterns cache invalidated');
        } catch (error) {
            logger.warn({ error }, 'Failed to invalidate cache');
        }
    }

    private async analyzePatterns(): Promise<PatternAnalysisResult> {
        const startTime = Date.now();

        // Fetch complaints from last 7 days
        const timeWindowHours = 168; // 7 days
        const since = new Date(Date.now() - timeWindowHours * 60 * 60 * 1000);

        // Get all cases with their first customer message
        const cases = await Case.findAll({
            where: {
                createdAt: { [Op.gte]: since },
                status: {
                    [Op.notIn]: [CaseStatus.CLOSED],
                },
            },
            include: [
                {
                    model: Category,
                    as: 'category',
                    attributes: ['id', 'code', 'name'],
                },
            ],
            order: [['createdAt', 'DESC']],
            limit: 500, // Limit for performance
        });

        if (cases.length === 0) {
            return {
                patterns: [],
                totalComplaintsAnalyzed: 0,
                generatedAt: new Date().toISOString(),
                nextRefreshAt: new Date(Date.now() + CACHE_TTL_SECONDS * 1000).toISOString(),
                analysisDurationMs: Date.now() - startTime,
                fromCache: false,
            };
        }

        // Get first customer message for each case
        const complaints: ComplaintInput[] = [];

        for (const caseItem of cases) {
            // Get first customer message
            const firstMessage = await Message.findOne({
                where: {
                    conversationId: {
                        [Op.in]: await this.getConversationIdsForCase(caseItem.id),
                    },
                    senderType: SenderType.CUSTOMER,
                },
                order: [['createdAt', 'ASC']],
            });

            if (firstMessage && firstMessage.content) {
                const category = (caseItem as any).category;
                complaints.push({
                    case_id: caseItem.id,
                    case_number: caseItem.caseNumber,
                    category_code: category?.code || 'GENERAL',
                    category_name: category?.name || 'General',
                    customer_message: firstMessage.content,
                    created_at: caseItem.createdAt.toISOString(),
                    priority: caseItem.priority,
                });
            }
        }

        if (complaints.length < 3) {
            // Not enough complaints to detect patterns
            return {
                patterns: [],
                totalComplaintsAnalyzed: complaints.length,
                generatedAt: new Date().toISOString(),
                nextRefreshAt: new Date(Date.now() + CACHE_TTL_SECONDS * 1000).toISOString(),
                analysisDurationMs: Date.now() - startTime,
                fromCache: false,
            };
        }

        // Call AI Engine for pattern analysis
        try {
            const response = await fetch(`${this.aiEngineUrl}/api/v1/analytics/analyze-patterns`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    complaints,
                    min_cluster_size: 3,
                    time_window_hours: timeWindowHours,
                }),
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`AI Engine error: ${response.status} - ${errorText}`);
            }

            const aiResult = (await response.json()) as {
                patterns?: Array<{
                    id: string;
                    title: string;
                    summary: string;
                    severity: string;
                    case_count: number;
                    category_code: string;
                    category_name: string;
                    keywords: string[];
                    sample_case_ids: string[];
                    sample_case_numbers: string[];
                    time_range: string;
                    suggested_team: string;
                    suggested_action: string;
                    trend: string;
                }>;
                total_complaints_analyzed?: number;
            };

            // Transform AI response to our format
            const patterns: DetectedPattern[] = (aiResult.patterns || []).map((p) => ({
                id: p.id,
                title: p.title,
                summary: p.summary,
                severity: p.severity as DetectedPattern['severity'],
                caseCount: p.case_count,
                categoryCode: p.category_code,
                categoryName: p.category_name,
                keywords: p.keywords,
                sampleCaseIds: p.sample_case_ids,
                sampleCaseNumbers: p.sample_case_numbers,
                timeRange: p.time_range,
                suggestedTeam: p.suggested_team,
                suggestedAction: p.suggested_action,
                trend: p.trend as DetectedPattern['trend'],
            }));

            return {
                patterns,
                totalComplaintsAnalyzed: aiResult.total_complaints_analyzed || complaints.length,
                generatedAt: new Date().toISOString(),
                nextRefreshAt: new Date(Date.now() + CACHE_TTL_SECONDS * 1000).toISOString(),
                analysisDurationMs: Date.now() - startTime,
                fromCache: false,
            };
        } catch (error) {
            logger.error({ error }, 'Failed to call AI Engine for pattern analysis');

            // Return empty patterns on error
            return {
                patterns: [],
                totalComplaintsAnalyzed: complaints.length,
                generatedAt: new Date().toISOString(),
                nextRefreshAt: new Date(Date.now() + CACHE_TTL_SECONDS * 1000).toISOString(),
                analysisDurationMs: Date.now() - startTime,
                fromCache: false,
            };
        }
    }

    private async getConversationIdsForCase(caseId: string): Promise<string[]> {
        const { Conversation } = await import('../models/Conversation');
        const conversations = await Conversation.findAll({
            where: { caseId },
            attributes: ['id'],
        });
        return conversations.map((c) => c.id);
    }

    async triggerRefresh(): Promise<void> {
        logger.info('Manually triggering pattern analysis refresh');
        await this.invalidateCache();
        await this.getComplaintPatterns(true);
    }
}

export const analyticsService = new AnalyticsService();
