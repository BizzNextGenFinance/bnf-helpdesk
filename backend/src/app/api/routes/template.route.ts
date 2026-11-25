import { Router } from 'express';
import { responseTemplateController } from '../controllers/ResponseTemplateController';
import { requireAuth, requireRole } from '../middlewares/auth';
import { UserRole } from '../../models';

const router = Router();

router.get(
    '/response',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.GRO, UserRole.AGENT),
    responseTemplateController.listResponseTemplates.bind(responseTemplateController)
);

router.get(
    '/response/:id',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.GRO, UserRole.AGENT),
    responseTemplateController.getResponseTemplateById.bind(responseTemplateController)
);

export default router;
