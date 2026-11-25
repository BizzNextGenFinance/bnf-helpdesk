import { Router } from 'express';
import { userController } from '../controllers/UserController';
import { requireAuth, requireRole } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import {
    createUserSchema,
    updateUserSchema,
    listUsersSchema,
    getUserByIdSchema,
    userQueueSchema,
    getUserQueuesSchema,
    acceptInvitationSchema,
    resendInvitationSchema,
} from '../validators/userValidators';
import { UserRole } from '../../models';

const router = Router();

router.post(
    '/accept-invitation',
    validate(acceptInvitationSchema),
    userController.acceptInvitation.bind(userController)
);

router.post(
    '/',
    requireAuth,
    requireRole(UserRole.ADMIN),
    validate(createUserSchema),
    userController.createUser.bind(userController)
);

router.get(
    '/',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.GRO),
    validate(listUsersSchema),
    userController.listUsers.bind(userController)
);

router.get(
    '/:id',
    requireAuth,
    validate(getUserByIdSchema),
    userController.getUserById.bind(userController)
);

router.patch(
    '/:id',
    requireAuth,
    requireRole(UserRole.ADMIN),
    validate(updateUserSchema),
    userController.updateUser.bind(userController)
);

router.delete(
    '/:id',
    requireAuth,
    requireRole(UserRole.ADMIN),
    validate(getUserByIdSchema),
    userController.deleteUser.bind(userController)
);

router.post(
    '/:id/activate',
    requireAuth,
    requireRole(UserRole.ADMIN),
    validate(getUserByIdSchema),
    userController.activateUser.bind(userController)
);

router.post(
    '/:id/deactivate',
    requireAuth,
    requireRole(UserRole.ADMIN),
    validate(getUserByIdSchema),
    userController.deactivateUser.bind(userController)
);

router.post(
    '/:id/suspend',
    requireAuth,
    requireRole(UserRole.ADMIN),
    validate(getUserByIdSchema),
    userController.suspendUser.bind(userController)
);

router.post(
    '/:id/resend-invitation',
    requireAuth,
    requireRole(UserRole.ADMIN),
    validate(resendInvitationSchema),
    userController.resendInvitation.bind(userController)
);

router.post(
    '/:id/queues/:queueId',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.SUPERVISOR),
    validate(userQueueSchema),
    userController.assignToQueue.bind(userController)
);

router.delete(
    '/:id/queues/:queueId',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.SUPERVISOR),
    validate(userQueueSchema),
    userController.removeFromQueue.bind(userController)
);

router.get(
    '/:id/queues',
    requireAuth,
    validate(getUserQueuesSchema),
    userController.getUserQueues.bind(userController)
);

export default router;
