import { Router } from 'express';
import { authController } from '../controllers/AuthController';
import { requireAuth } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import {
    loginSchema,
    changePasswordSchema,
    forgotPasswordSchema,
    resetPasswordSchema,
} from '../validators/authValidators';

const router = Router();

router.post('/login', validate(loginSchema), authController.login.bind(authController));

router.post('/refresh', authController.refresh.bind(authController));

router.post('/logout', authController.logout.bind(authController));

router.post('/logout-all', requireAuth, authController.logoutAll.bind(authController));

router.get('/me', requireAuth, authController.me.bind(authController));

router.post(
    '/change-password',
    requireAuth,
    validate(changePasswordSchema),
    authController.changePassword.bind(authController)
);

router.post(
    '/forgot-password',
    validate(forgotPasswordSchema),
    authController.forgotPassword.bind(authController)
);

router.post(
    '/reset-password',
    validate(resetPasswordSchema),
    authController.resetPassword.bind(authController)
);

router.get('/sessions', requireAuth, authController.getSessions.bind(authController));

router.delete(
    '/sessions/:sessionId',
    requireAuth,
    authController.revokeSession.bind(authController)
);

export default router;
