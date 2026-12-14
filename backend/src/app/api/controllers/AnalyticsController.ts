import { Request, Response, NextFunction } from 'express';
import { analyticsService } from '../../services/AnalyticsService';
import { UserRole } from '../../models';
import { Forbidden } from '../../common/error';
import logger from '../../common/logger';

class AnalyticsController {
    async getComplaintPatterns(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const viewerRole = req.user?.role;

            // Only GRO and ADMIN can view patterns
            if (viewerRole !== UserRole.GRO && viewerRole !== UserRole.ADMIN) {
                throw new Forbidden(
                    'Only GRO and Admin can view complaint patterns',
                    'AE-ANALYTICS001'
                );
            }

            const forceRefresh = req.query.refresh === 'true';
            const result = await analyticsService.getComplaintPatterns(forceRefresh);

            res.status(200).json({
                success: true,
                data: result,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async refreshPatterns(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const viewerRole = req.user?.role;

            // Only GRO and ADMIN can trigger refresh
            if (viewerRole !== UserRole.GRO && viewerRole !== UserRole.ADMIN) {
                throw new Forbidden('Only GRO and Admin can refresh patterns', 'AE-ANALYTICS002');
            }

            logger.info({ userId: req.user?.id }, 'Manual pattern refresh triggered');

            // Trigger refresh in background and return immediately
            analyticsService.triggerRefresh().catch((err) => {
                logger.error({ error: err }, 'Background pattern refresh failed');
            });

            res.status(202).json({
                success: true,
                message: 'Pattern refresh initiated. Check back in a few seconds.',
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }
}

export const analyticsController = new AnalyticsController();
