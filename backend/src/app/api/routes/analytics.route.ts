import { Router } from 'express';
import { analyticsController } from '../controllers/AnalyticsController';
import { requireAuth, requireRole } from '../middlewares/auth';
import { UserRole } from '../../models';

const router = Router();

// Get complaint patterns (from cache or fresh)
router.get(
    '/complaint-patterns',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO),
    analyticsController.getComplaintPatterns.bind(analyticsController)
);

// Manually trigger pattern refresh
router.post(
    '/complaint-patterns/refresh',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO),
    analyticsController.refreshPatterns.bind(analyticsController)
);

export default router;
