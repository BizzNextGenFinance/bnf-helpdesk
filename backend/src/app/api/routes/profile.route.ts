import { Router } from 'express';
import { profileController } from '../controllers/ProfileController';
import { requireAuth } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import { updateProfileSchema } from '../validators/userValidators';

const router = Router();

router.get('/', requireAuth, profileController.getProfile.bind(profileController));

router.patch(
    '/',
    requireAuth,
    validate(updateProfileSchema),
    profileController.updateProfile.bind(profileController)
);

router.get('/queues', requireAuth, profileController.getMyQueues.bind(profileController));

export default router;
