import { Router } from 'express';
import { attachmentController } from '../controllers/AttachmentController';
import { requireAuth, requireRole } from '../middlewares/auth';
import { UserRole } from '../../models';

const router = Router();

router.get(
    '/:id/download',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.GRO, UserRole.AGENT),
    attachmentController.downloadAttachment.bind(attachmentController)
);

router.delete(
    '/:id',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.GRO, UserRole.AGENT),
    attachmentController.deleteAttachment.bind(attachmentController)
);

export default router;
