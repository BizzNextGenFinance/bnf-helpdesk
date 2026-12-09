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

export default router;
