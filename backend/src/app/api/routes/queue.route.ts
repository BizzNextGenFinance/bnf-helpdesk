import { Router } from 'express';
import { queueController } from '../controllers/QueueController';
import { requireAuth, requireRole } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import {
    createQueueSchema,
    updateQueueSchema,
    listQueuesSchema,
    getQueueByIdSchema,
    queueIdParamSchema,
    queueCategoryParamSchema,
    queueMemberParamSchema,
} from '../validators/queueValidators';
import { UserRole } from '../../models';

const router = Router();

router.post(
    '/',
    requireAuth,
    requireRole(UserRole.ADMIN),
    validate(createQueueSchema),
    queueController.createQueue.bind(queueController)
);

router.get(
    '/',
    requireAuth,
    validate(listQueuesSchema),
    queueController.listQueues.bind(queueController)
);

router.get(
    '/:id',
    requireAuth,
    validate(getQueueByIdSchema),
    queueController.getQueueById.bind(queueController)
);

router.patch(
    '/:id',
    requireAuth,
    requireRole(UserRole.ADMIN),
    validate(updateQueueSchema),
    queueController.updateQueue.bind(queueController)
);

router.delete(
    '/:id',
    requireAuth,
    requireRole(UserRole.ADMIN),
    validate(queueIdParamSchema),
    queueController.deleteQueue.bind(queueController)
);

router.post(
    '/:id/activate',
    requireAuth,
    requireRole(UserRole.ADMIN),
    validate(queueIdParamSchema),
    queueController.activateQueue.bind(queueController)
);

router.post(
    '/:id/deactivate',
    requireAuth,
    requireRole(UserRole.ADMIN),
    validate(queueIdParamSchema),
    queueController.deactivateQueue.bind(queueController)
);

router.get(
    '/:id/members',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.GRO),
    validate(queueIdParamSchema),
    queueController.getQueueMembers.bind(queueController)
);

router.get(
    '/:id/stats',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.GRO),
    validate(queueIdParamSchema),
    queueController.getQueueStats.bind(queueController)
);

router.post(
    '/:id/default',
    requireAuth,
    requireRole(UserRole.ADMIN),
    validate(queueIdParamSchema),
    queueController.setDefaultQueue.bind(queueController)
);

router.get(
    '/:id/categories',
    requireAuth,
    requireRole(UserRole.ADMIN),
    validate(queueIdParamSchema),
    queueController.getQueueCategories.bind(queueController)
);

router.post(
    '/:id/categories/:categoryId',
    requireAuth,
    requireRole(UserRole.ADMIN),
    validate(queueCategoryParamSchema),
    queueController.assignCategory.bind(queueController)
);

router.delete(
    '/:id/categories/:categoryId',
    requireAuth,
    requireRole(UserRole.ADMIN),
    validate(queueCategoryParamSchema),
    queueController.removeCategory.bind(queueController)
);

router.post(
    '/:id/members/:userId',
    requireAuth,
    requireRole(UserRole.ADMIN),
    validate(queueMemberParamSchema),
    queueController.addMember.bind(queueController)
);

router.delete(
    '/:id/members/:userId',
    requireAuth,
    requireRole(UserRole.ADMIN),
    validate(queueMemberParamSchema),
    queueController.removeMember.bind(queueController)
);

export default router;
