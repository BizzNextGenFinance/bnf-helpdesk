import { Router } from 'express';
import { executiveAnalyticsController } from '../controllers/ExecutiveAnalyticsController';
import { requireAuth } from '../middlewares/auth';

const router = Router();

/**
 * @route GET /api/v1/executive/metrics
 * @desc Get executive dashboard metrics (AI %, CSAT, etc.)
 * @query period - Number of days to analyze (default: 30, max: 365)
 * @query refresh - Force refresh cache (true/false)
 * @access ADMIN, SUPERVISOR, GRO
 */
router.get('/metrics', requireAuth, executiveAnalyticsController.getMetrics);

/**
 * @route POST /api/v1/executive/refresh
 * @desc Manually invalidate metrics cache
 * @access ADMIN only
 */
router.post('/refresh', requireAuth, executiveAnalyticsController.refreshMetrics);

export default router;
