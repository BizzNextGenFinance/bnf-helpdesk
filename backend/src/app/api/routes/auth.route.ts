import { Router } from 'express';
import { authController } from '../controllers/AuthController';
import { customerAuthController } from '../controllers/CustomerAuthController';
import { requireAuth } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import {
    loginSchema,
    changePasswordSchema,
    forgotPasswordSchema,
    resetPasswordSchema,
} from '../validators/authValidators';

const router = Router();

// Customer OTP auth — public, no middleware
router.post(
    '/customer/request-otp',
    customerAuthController.requestOtp.bind(customerAuthController)
);
router.post('/customer/verify-otp', customerAuthController.verifyOtp.bind(customerAuthController));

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
