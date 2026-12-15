import { Op, fn, col, literal } from 'sequelize';
import { Conversation, Case, Message } from '../models';
import { ConversationResolutionType, ChannelType, CaseStatus, SenderType } from '../models/enums';
import { redis } from '../connections/redis';
import logger from '../common/logger';

const CACHE_KEY_PREFIX = 'executive_analytics';
const CACHE_TTL_SECONDS = 5 * 60; // 5 minutes

export interface ExecutiveMetrics {
    summary: {
        totalConversations: number;
        aiResolvedCount: number;
        agentResolvedCount: number;
        escalatedCount: number;
        abandonedCount: number;
        aiHandledPercentage: number;
        avgCsatScore: number;
        csatResponseRate: number;
        totalCases: number;
        resolvedCases: number;
    };
    resolutionBreakdown: {
        type: string;
        count: number;
        percentage: number;
    }[];
    csatByChannel: {
        channel: string;
        avgScore: number;
        responseCount: number;
    }[];
    csatByResolvedBy: {
        resolvedBy: string;
        avgScore: number;
        responseCount: number;
    }[];
    trendData: {
        date: string;
        totalConversations: number;
        aiResolved: number;
        aiPercentage: number;
        avgCsat: number;
    }[];
    channelDistribution: {
        channel: string;
        count: number;
        percentage: number;
    }[];
    periodComparison: {
        current: { aiPercentage: number; avgCsat: number; totalCases: number };
        previous: { aiPercentage: number; avgCsat: number; totalCases: number };
        aiPercentageChange: number;
        csatChange: number;
        caseVolumeChange: number;
    };
    generatedAt: string;
    periodDays: number;
    fromCache: boolean;
}

class ExecutiveAnalyticsService {
    async getMetrics(
        periodDays: number = 30,
        forceRefresh: boolean = false
    ): Promise<ExecutiveMetrics> {
        const cacheKey = `${CACHE_KEY_PREFIX}:${periodDays}`;

        if (!forceRefresh) {
            const cached = await this.getFromCache(cacheKey);
            if (cached) {
                return { ...cached, fromCache: true };
            }
        }

        const metrics = await this.calculateMetrics(periodDays);
        await this.saveToCache(cacheKey, metrics);

        return { ...metrics, fromCache: false };
    }

    private async getFromCache(key: string): Promise<ExecutiveMetrics | null> {
        try {
            const cached = await redis.get(key);
            if (cached) {
                return JSON.parse(cached);
            }
        } catch (error) {
            logger.warn({ error }, 'Failed to read executive analytics from cache');
        }
        return null;
    }

    private async saveToCache(key: string, data: ExecutiveMetrics): Promise<void> {
        try {
            await redis.setex(key, CACHE_TTL_SECONDS, JSON.stringify(data));
        } catch (error) {
            logger.warn({ error }, 'Failed to cache executive analytics');
        }
    }

    private async calculateMetrics(periodDays: number): Promise<ExecutiveMetrics> {
        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - periodDays);

        const previousStartDate = new Date(startDate);
        previousStartDate.setDate(previousStartDate.getDate() - periodDays);

        // Get conversation stats for current period
        const conversationStats = await this.getConversationStats(startDate, endDate);

        // Get CSAT stats
        const csatStats = await this.getCsatStats(startDate, endDate);

        // Get trend data (daily breakdown)
        const trendData = await this.getTrendData(startDate, endDate);

        // Get channel distribution
        const channelDistribution = await this.getChannelDistribution(startDate, endDate);

        // Get previous period for comparison
        const previousConversationStats = await this.getConversationStats(
            previousStartDate,
            startDate
        );
        const previousCsatStats = await this.getCsatStats(previousStartDate, startDate);

        // Calculate resolution breakdown
        const totalResolved =
            conversationStats.aiResolved +
            conversationStats.agentResolved +
            conversationStats.escalated +
            conversationStats.abandoned;

        const resolutionBreakdown = [
            {
                type: 'AI Resolved',
                count: conversationStats.aiResolved,
                percentage:
                    totalResolved > 0 ? (conversationStats.aiResolved / totalResolved) * 100 : 0,
            },
            {
                type: 'Agent Resolved',
                count: conversationStats.agentResolved,
                percentage:
                    totalResolved > 0 ? (conversationStats.agentResolved / totalResolved) * 100 : 0,
            },
            {
                type: 'Escalated',
                count: conversationStats.escalated,
                percentage:
                    totalResolved > 0 ? (conversationStats.escalated / totalResolved) * 100 : 0,
            },
            {
                type: 'Abandoned',
                count: conversationStats.abandoned,
                percentage:
                    totalResolved > 0 ? (conversationStats.abandoned / totalResolved) * 100 : 0,
            },
        ];

        // Calculate AI handled percentage
        const aiHandledPercentage =
            conversationStats.total > 0
                ? (conversationStats.aiResolved / conversationStats.total) * 100
                : 0;

        const previousAiPercentage =
            previousConversationStats.total > 0
                ? (previousConversationStats.aiResolved / previousConversationStats.total) * 100
                : 0;

        return {
            summary: {
                totalConversations: conversationStats.total,
                aiResolvedCount: conversationStats.aiResolved,
                agentResolvedCount: conversationStats.agentResolved,
                escalatedCount: conversationStats.escalated,
                abandonedCount: conversationStats.abandoned,
                aiHandledPercentage: Math.round(aiHandledPercentage * 10) / 10,
                avgCsatScore: csatStats.avgScore,
                csatResponseRate: csatStats.responseRate,
                totalCases: conversationStats.totalCases,
                resolvedCases: conversationStats.resolvedCases,
            },
            resolutionBreakdown,
            csatByChannel: csatStats.byChannel,
            csatByResolvedBy: csatStats.byResolvedBy,
            trendData,
            channelDistribution,
            periodComparison: {
                current: {
                    aiPercentage: Math.round(aiHandledPercentage * 10) / 10,
                    avgCsat: csatStats.avgScore,
                    totalCases: conversationStats.totalCases,
                },
                previous: {
                    aiPercentage: Math.round(previousAiPercentage * 10) / 10,
                    avgCsat: previousCsatStats.avgScore,
                    totalCases: previousConversationStats.totalCases,
                },
                aiPercentageChange:
                    Math.round((aiHandledPercentage - previousAiPercentage) * 10) / 10,
                csatChange: Math.round((csatStats.avgScore - previousCsatStats.avgScore) * 10) / 10,
                caseVolumeChange:
                    previousConversationStats.totalCases > 0
                        ? Math.round(
                              ((conversationStats.totalCases -
                                  previousConversationStats.totalCases) /
                                  previousConversationStats.totalCases) *
                                  100
                          )
                        : 0,
            },
            generatedAt: new Date().toISOString(),
            periodDays,
            fromCache: false,
        };
    }

    private async getConversationStats(
        startDate: Date,
        endDate: Date
    ): Promise<{
        total: number;
        aiResolved: number;
        agentResolved: number;
        escalated: number;
        abandoned: number;
        totalCases: number;
        resolvedCases: number;
    }> {
        // Count conversations by resolution type
        const conversations = (await Conversation.findAll({
            where: {
                createdAt: { [Op.between]: [startDate, endDate] },
            },
            attributes: ['resolutionType', [fn('COUNT', col('id')), 'count']],
            group: ['resolutionType'],
            raw: true,
        })) as unknown as { resolutionType: ConversationResolutionType; count: string }[];

        const stats = {
            total: 0,
            aiResolved: 0,
            agentResolved: 0,
            escalated: 0,
            abandoned: 0,
            totalCases: 0,
            resolvedCases: 0,
        };

        for (const row of conversations) {
            const count = parseInt(row.count, 10);
            stats.total += count;

            switch (row.resolutionType) {
                case ConversationResolutionType.AI_RESOLVED:
                    stats.aiResolved = count;
                    break;
                case ConversationResolutionType.AGENT_RESOLVED:
                    stats.agentResolved = count;
                    break;
                case ConversationResolutionType.ESCALATED:
                    stats.escalated = count;
                    break;
                case ConversationResolutionType.ABANDONED:
                    stats.abandoned = count;
                    break;
            }
        }

        // Get case stats
        const totalCases = await Case.count({
            where: {
                createdAt: { [Op.between]: [startDate, endDate] },
            },
        });

        const resolvedCases = await Case.count({
            where: {
                createdAt: { [Op.between]: [startDate, endDate] },
                status: { [Op.in]: [CaseStatus.RESOLVED, CaseStatus.CLOSED] },
            },
        });

        stats.totalCases = totalCases;
        stats.resolvedCases = resolvedCases;

        return stats;
    }

    private async getCsatStats(
        startDate: Date,
        endDate: Date
    ): Promise<{
        avgScore: number;
        responseRate: number;
        byChannel: { channel: string; avgScore: number; responseCount: number }[];
        byResolvedBy: { resolvedBy: string; avgScore: number; responseCount: number }[];
    }> {
        // Get overall CSAT from cases
        const csatCases = (await Case.findAll({
            where: {
                createdAt: { [Op.between]: [startDate, endDate] },
                csatScore: { [Op.ne]: null },
            },
            attributes: [
                [fn('AVG', col('csat_score')), 'avgScore'],
                [fn('COUNT', col('id')), 'responseCount'],
            ],
            raw: true,
        })) as unknown as { avgScore: string | null; responseCount: string }[];

        const totalCases = await Case.count({
            where: {
                createdAt: { [Op.between]: [startDate, endDate] },
                status: { [Op.in]: [CaseStatus.RESOLVED, CaseStatus.CLOSED] },
            },
        });

        const avgScore = csatCases[0]?.avgScore ? parseFloat(csatCases[0].avgScore) : 0;
        const responseCount = csatCases[0]?.responseCount
            ? parseInt(csatCases[0].responseCount, 10)
            : 0;
        const responseRate = totalCases > 0 ? (responseCount / totalCases) * 100 : 0;

        // Get CSAT by channel
        const byChannel = (await Case.findAll({
            where: {
                createdAt: { [Op.between]: [startDate, endDate] },
                csatScore: { [Op.ne]: null },
            },
            attributes: [
                'channel',
                [fn('AVG', col('csat_score')), 'avgScore'],
                [fn('COUNT', col('id')), 'responseCount'],
            ],
            group: ['channel'],
            raw: true,
        })) as unknown as { channel: ChannelType; avgScore: string; responseCount: string }[];

        // Get CSAT by resolved by (AI vs Human)
        const byResolvedBy = (await Case.findAll({
            where: {
                createdAt: { [Op.between]: [startDate, endDate] },
                csatScore: { [Op.ne]: null },
            },
            attributes: [
                'humanHandover',
                [fn('AVG', col('csat_score')), 'avgScore'],
                [fn('COUNT', col('id')), 'responseCount'],
            ],
            group: ['humanHandover'],
            raw: true,
        })) as unknown as { humanHandover: boolean; avgScore: string; responseCount: string }[];

        return {
            avgScore: Math.round(avgScore * 10) / 10,
            responseRate: Math.round(responseRate * 10) / 10,
            byChannel: byChannel.map((row) => ({
                channel: row.channel,
                avgScore: Math.round(parseFloat(row.avgScore) * 10) / 10,
                responseCount: parseInt(row.responseCount, 10),
            })),
            byResolvedBy: byResolvedBy.map((row) => ({
                resolvedBy: row.humanHandover ? 'Agent' : 'AI',
                avgScore: Math.round(parseFloat(row.avgScore) * 10) / 10,
                responseCount: parseInt(row.responseCount, 10),
            })),
        };
    }

    private async getTrendData(
        startDate: Date,
        endDate: Date
    ): Promise<
        {
            date: string;
            totalConversations: number;
            aiResolved: number;
            aiPercentage: number;
            avgCsat: number;
        }[]
    > {
        // Get daily conversation stats
        const dailyConversations = (await Conversation.findAll({
            where: {
                createdAt: { [Op.between]: [startDate, endDate] },
            },
            attributes: [
                [fn('DATE', col('created_at')), 'date'],
                [fn('COUNT', col('id')), 'total'],
                [
                    fn(
                        'SUM',
                        literal(`CASE WHEN resolution_type = 'AI_RESOLVED' THEN 1 ELSE 0 END`)
                    ),
                    'aiResolved',
                ],
            ],
            group: [fn('DATE', col('created_at'))],
            order: [[fn('DATE', col('created_at')), 'ASC']],
            raw: true,
        })) as unknown as { date: string; total: string; aiResolved: string }[];

        // Get daily CSAT
        const dailyCsat = (await Case.findAll({
            where: {
                createdAt: { [Op.between]: [startDate, endDate] },
                csatScore: { [Op.ne]: null },
            },
            attributes: [
                [fn('DATE', col('created_at')), 'date'],
                [fn('AVG', col('csat_score')), 'avgCsat'],
            ],
            group: [fn('DATE', col('created_at'))],
            raw: true,
        })) as unknown as { date: string; avgCsat: string }[];

        const csatMap = new Map(dailyCsat.map((row) => [row.date, parseFloat(row.avgCsat)]));

        return dailyConversations.map((row) => {
            const total = parseInt(row.total, 10);
            const aiResolved = parseInt(row.aiResolved, 10);
            return {
                date: row.date,
                totalConversations: total,
                aiResolved,
                aiPercentage: total > 0 ? Math.round((aiResolved / total) * 100) : 0,
                avgCsat: csatMap.get(row.date) ? Math.round(csatMap.get(row.date)! * 10) / 10 : 0,
            };
        });
    }

    private async getChannelDistribution(
        startDate: Date,
        endDate: Date
    ): Promise<{ channel: string; count: number; percentage: number }[]> {
        const channelStats = (await Conversation.findAll({
            where: {
                createdAt: { [Op.between]: [startDate, endDate] },
            },
            attributes: ['channel', [fn('COUNT', col('id')), 'count']],
            group: ['channel'],
            raw: true,
        })) as unknown as { channel: ChannelType; count: string }[];

        const total = channelStats.reduce((sum, row) => sum + parseInt(row.count, 10), 0);

        return channelStats.map((row) => {
            const count = parseInt(row.count, 10);
            return {
                channel: row.channel,
                count,
                percentage: total > 0 ? Math.round((count / total) * 100) : 0,
            };
        });
    }

    async invalidateCache(): Promise<void> {
        try {
            const keys = await redis.keys(`${CACHE_KEY_PREFIX}:*`);
            if (keys.length > 0) {
                await redis.del(...keys);
            }
            logger.info('Executive analytics cache invalidated');
        } catch (error) {
            logger.warn({ error }, 'Failed to invalidate executive analytics cache');
        }
    }
}

export const executiveAnalyticsService = new ExecutiveAnalyticsService();
