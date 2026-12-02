import { Router } from 'express';
import { categoryController } from '../controllers/CategoryController';
import { requireAuth, requireRole } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import {
    createCategorySchema,
    updateCategorySchema,
    listCategoriesSchema,
    getCategoryByIdSchema,
    categoryIdParamSchema,
    categoryQueueLinkSchema,
} from '../validators/categoryValidators';
import { UserRole } from '../../models';

const router = Router();

router.post(
    '/',
    requireAuth,
    requireRole(UserRole.ADMIN),
    validate(createCategorySchema),
    categoryController.createCategory.bind(categoryController)
);

router.get(
    '/',
    requireAuth,
    validate(listCategoriesSchema),
    categoryController.listCategories.bind(categoryController)
);

router.get('/tree', requireAuth, categoryController.getCategoryTree.bind(categoryController));

// Public endpoint for AI Engine to lookup category by code
router.get(
    '/by-code/:code',
    categoryController.getCategoryByCode.bind(categoryController)
);

router.get(
    '/:id',
    requireAuth,
    validate(getCategoryByIdSchema),
    categoryController.getCategoryById.bind(categoryController)
);

router.get(
    '/:id/path',
    requireAuth,
    validate(getCategoryByIdSchema),
    categoryController.getCategoryPath.bind(categoryController)
);

router.patch(
    '/:id',
    requireAuth,
    requireRole(UserRole.ADMIN),
    validate(updateCategorySchema),
    categoryController.updateCategory.bind(categoryController)
);

router.delete(
    '/:id',
    requireAuth,
    requireRole(UserRole.ADMIN),
    validate(categoryIdParamSchema),
    categoryController.deleteCategory.bind(categoryController)
);

router.post(
    '/:id/activate',
    requireAuth,
    requireRole(UserRole.ADMIN),
    validate(categoryIdParamSchema),
    categoryController.activateCategory.bind(categoryController)
);

router.post(
    '/:id/deactivate',
    requireAuth,
    requireRole(UserRole.ADMIN),
    validate(categoryIdParamSchema),
    categoryController.deactivateCategory.bind(categoryController)
);

router.post(
    '/:id/queues/:queueId',
    requireAuth,
    requireRole(UserRole.ADMIN),
    validate(categoryQueueLinkSchema),
    categoryController.linkCategoryToQueue.bind(categoryController)
);

router.delete(
    '/:id/queues/:queueId',
    requireAuth,
    requireRole(UserRole.ADMIN),
    validate(categoryQueueLinkSchema),
    categoryController.unlinkCategoryFromQueue.bind(categoryController)
);

// ─── Category Member Routes ──────────────────────────────────────────────────

router.get(
    '/:id/members',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO),
    validate(categoryIdParamSchema),
    categoryController.getCategoryMembers.bind(categoryController)
);

router.get(
    '/:id/available-agents',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.GRO),
    validate(categoryIdParamSchema),
    categoryController.getAvailableAgentsForCategory.bind(categoryController)
);

router.post(
    '/:id/members',
    requireAuth,
    requireRole(UserRole.ADMIN),
    validate(categoryIdParamSchema),
    categoryController.addCategoryMember.bind(categoryController)
);

router.delete(
    '/:id/members/:userId',
    requireAuth,
    requireRole(UserRole.ADMIN),
    categoryController.removeCategoryMember.bind(categoryController)
);

export default router;
