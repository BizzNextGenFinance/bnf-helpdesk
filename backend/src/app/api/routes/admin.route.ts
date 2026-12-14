import { Router } from 'express';
import { adminController } from '../controllers/AdminController';
import { requireAuth, requireRole } from '../middlewares/auth';
import { UserRole } from '../../models';

const router = Router();

router.get(
    '/dashboard',
    requireAuth,
    requireRole(UserRole.ADMIN),
    adminController.getDashboard.bind(adminController)
);

// AI Settings (Kill Switch)
router.get(
    '/settings/ai',
    requireAuth,
    requireRole(UserRole.ADMIN),
    adminController.getAISettings.bind(adminController)
);

router.put(
    '/settings/ai',
    requireAuth,
    requireRole(UserRole.ADMIN),
    adminController.toggleAI.bind(adminController)
);

export default router;
