import { Op } from 'sequelize';
import { sequelize } from '../connections/database';
import { redis } from '../connections/redis';
import {
    User,
    UserRole,
    UserStatus,
    Case,
    CaseStatus,
    Category,
    Queue,
    SlaConfig,
    Document,
    AuditLog,
} from '../models';
import {
    userRepository,
    categoryRepository,
    queueRepository,
    slaConfigRepository,
    documentRepository,
    auditLogRepository,
} from '../repositories';
import { aiService } from './AIService';
import logger from '../common/logger';

export interface ServiceHealth {
    name: string;
    status: 'up' | 'down' | 'degraded';
    latency?: number;
    message?: string;
}

export interface UserStats {
    total: number;
    active: number;
    byRole: {
        ADMIN: number;
        GRO: number;
        AGENT: number;
    };
}

export interface ConfigStats {
    categories: number;
    queues: number;
    slaConfigs: number;
    knowledgeDocs: number;
}

export interface RecentActivity {
    id: string;
    action: string;
    entityType: string;
    entityId: string | null;
    description: string;
    performedBy: string | null;
    performedByName: string | null;
    timestamp: Date;
}

export interface AdminDashboardStats {
    systemHealth: {
        overall: 'healthy' | 'degraded' | 'unhealthy';
        services: ServiceHealth[];
    };
    userStats: UserStats;
    caseStats: {
        totalActive: number;
        todayCreated: number;
        todayResolved: number;
    };
    configStats: ConfigStats;
    recentActivity: RecentActivity[];
}

class AdminService {
    async getDashboardStats(): Promise<AdminDashboardStats> {
        const [systemHealth, userStats, caseStats, configStats, recentActivity] = await Promise.all(
            [
                this.getSystemHealth(),
                this.getUserStats(),
                this.getCaseStats(),
                this.getConfigStats(),
                this.getRecentActivity(),
            ]
        );

        return {
            systemHealth,
            userStats,
            caseStats,
            configStats,
            recentActivity,
        };
    }

    private async getSystemHealth(): Promise<{
        overall: 'healthy' | 'degraded' | 'unhealthy';
        services: ServiceHealth[];
    }> {
        const services: ServiceHealth[] = [];

        // Check Database
        try {
            const dbStart = Date.now();
            await sequelize.authenticate();
            const dbLatency = Date.now() - dbStart;
            services.push({
                name: 'Database',
                status: 'up',
                latency: dbLatency,
            });
        } catch (error) {
            services.push({
                name: 'Database',
                status: 'down',
                message: 'Connection failed',
            });
        }

        // Check Redis
        try {
            const redisStart = Date.now();
            await redis.ping();
            const redisLatency = Date.now() - redisStart;
            services.push({
                name: 'Redis',
                status: 'up',
                latency: redisLatency,
            });
        } catch (error) {
            services.push({
                name: 'Redis',
                status: 'down',
                message: 'Connection failed',
            });
        }

        // Check AI Service
        try {
            const aiHealth = await aiService.checkHealth();
            services.push({
                name: 'AI Service',
                status: aiHealth.status === 'healthy' ? 'up' : 'degraded',
                message: aiHealth.status,
            });
        } catch (error) {
            services.push({
                name: 'AI Service',
                status: 'down',
                message: 'Service unavailable',
            });
        }

        // Determine overall health
        const downCount = services.filter((s) => s.status === 'down').length;
        const degradedCount = services.filter((s) => s.status === 'degraded').length;

        let overall: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';
        if (downCount > 0) {
            overall = downCount >= 2 ? 'unhealthy' : 'degraded';
        } else if (degradedCount > 0) {
            overall = 'degraded';
        }

        return { overall, services };
    }

    private async getUserStats(): Promise<UserStats> {
        const users = await User.findAll({
            attributes: ['role', 'status'],
        });

        const total = users.length;
        const active = users.filter((u) => u.status === UserStatus.ACTIVE).length;

        const byRole = {
            ADMIN: 0,
            GRO: 0,
            AGENT: 0,
        };

        for (const user of users) {
            if (user.role === UserRole.ADMIN) byRole.ADMIN++;
            else if (user.role === UserRole.GRO) byRole.GRO++;
            else if (user.role === UserRole.AGENT) byRole.AGENT++;
        }

        return { total, active, byRole };
    }

    private async getCaseStats(): Promise<{
        totalActive: number;
        todayCreated: number;
        todayResolved: number;
    }> {
        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

        const activeStatuses = [
            CaseStatus.NEW,
            CaseStatus.ACKNOWLEDGED,
            CaseStatus.ASSIGNED,
            CaseStatus.IN_PROGRESS,
            CaseStatus.AWAIT_CUSTOMER,
            CaseStatus.AWAIT_INTERNAL,
            CaseStatus.AWAIT_EXTERNAL,
            CaseStatus.ESCALATED,
            CaseStatus.REOPENED,
        ];

        const [totalActive, todayCreated, todayResolved] = await Promise.all([
            Case.count({
                where: { status: { [Op.in]: activeStatuses } },
            }),
            Case.count({
                where: { createdAt: { [Op.gte]: todayStart } },
            }),
            Case.count({
                where: { resolvedAt: { [Op.gte]: todayStart } },
            }),
        ]);

        return { totalActive, todayCreated, todayResolved };
    }

    private async getConfigStats(): Promise<ConfigStats> {
        const [categories, queues, slaConfigs, knowledgeDocs] = await Promise.all([
            Category.count({ where: { isActive: true } }),
            Queue.count({ where: { isActive: true } }),
            SlaConfig.count({ where: { isActive: true } }),
            Document.count(),
        ]);

        return { categories, queues, slaConfigs, knowledgeDocs };
    }

    private async getRecentActivity(): Promise<RecentActivity[]> {
        try {
            const logs = await AuditLog.findAll({
                include: [
                    {
                        model: User,
                        as: 'user',
                        attributes: ['id', 'firstName', 'lastName'],
                        required: false,
                    },
                ],
                order: [['createdAt', 'DESC']],
                limit: 10,
            });

            return logs.map((log) => {
                const user = (log as AuditLog & { user?: User }).user;
                return {
                    id: log.id,
                    action: log.action,
                    entityType: log.entityType,
                    entityId: log.entityId,
                    description: this.formatActivityDescription(log),
                    performedBy: log.userId,
                    performedByName: user ? `${user.firstName} ${user.lastName}` : null,
                    timestamp: log.createdAt,
                };
            });
        } catch (error) {
            logger.warn({ error }, 'Failed to fetch audit logs for admin dashboard');
            return [];
        }
    }

    private formatActivityDescription(log: AuditLog): string {
        const action = log.action.toLowerCase().replace(/_/g, ' ');
        const entity = log.entityType.toLowerCase().replace(/_/g, ' ');
        return `${action} ${entity}`;
    }
}

export const adminService = new AdminService();
