import { Request, Response, NextFunction } from 'express';
import { executiveAnalyticsService } from '../../services/ExecutiveAnalyticsService';
import { UserRole } from '../../models';
import { Forbidden } from '../../common/error';
import logger from '../../common/logger';

class ExecutiveAnalyticsController {
    async getMetrics(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const viewerRole = req.user?.role;

            // Only ADMIN, SUPERVISOR, and GRO can view executive metrics
            if (
                viewerRole !== UserRole.ADMIN &&
                viewerRole !== UserRole.SUPERVISOR &&
                viewerRole !== UserRole.GRO
            ) {
                throw new Forbidden(
                    'Only Admin, Supervisor, and GRO can view executive metrics',
                    'AE-EXEC001'
                );
            }

            const periodDays = parseInt(req.query.period as string, 10) || 30;
            const forceRefresh = req.query.refresh === 'true';

            // Validate period (max 365 days)
            const validPeriod = Math.min(Math.max(periodDays, 7), 365);

            logger.info(
                { userId: req.user?.id, periodDays: validPeriod, forceRefresh },
                'Executive metrics requested'
            );

            const metrics = await executiveAnalyticsService.getMetrics(validPeriod, forceRefresh);

            res.status(200).json({
                success: true,
                data: metrics,
                meta: {
                    timestamp: new Date().toISOString(),
                    periodDays: validPeriod,
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async refreshMetrics(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const viewerRole = req.user?.role;

            if (viewerRole !== UserRole.ADMIN) {
                throw new Forbidden('Only Admin can manually refresh metrics', 'AE-EXEC002');
            }

            logger.info({ userId: req.user?.id }, 'Manual executive metrics refresh triggered');

            await executiveAnalyticsService.invalidateCache();

            res.status(202).json({
                success: true,
                message:
                    'Metrics cache invalidated. Fresh data will be calculated on next request.',
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }
}

export const executiveAnalyticsController = new ExecutiveAnalyticsController();
