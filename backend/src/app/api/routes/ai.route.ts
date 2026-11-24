import { Router } from 'express';
import { aiController } from '../controllers/AIController';
import { requireAuth, requireRole } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import {
    classifyIntentSchema,
    generateResponseSchema,
    suggestCategorySchema,
    analyzeSentimentSchema,
    suggestAgentResponseSchema,
    knowledgeSearchSchema,
} from '../validators/aiValidators';
import { UserRole } from '../../models';

const router = Router();

router.post(
    '/classify-intent',
    requireAuth,
    validate(classifyIntentSchema),
    aiController.classifyIntent.bind(aiController)
);

router.post(
    '/generate-response',
    requireAuth,
    validate(generateResponseSchema),
    aiController.generateResponse.bind(aiController)
);

router.post(
    '/suggest-category',
    requireAuth,
    validate(suggestCategorySchema),
    aiController.suggestCategory.bind(aiController)
);

router.post(
    '/analyze-sentiment',
    requireAuth,
    validate(analyzeSentimentSchema),
    aiController.analyzeSentiment.bind(aiController)
);

router.post(
    '/suggest-response',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.AGENT, UserRole.GRO),
    validate(suggestAgentResponseSchema),
    aiController.suggestAgentResponse.bind(aiController)
);

router.get(
    '/knowledge-search',
    requireAuth,
    validate(knowledgeSearchSchema),
    aiController.searchKnowledgeBase.bind(aiController)
);

router.get(
    '/health',
    requireAuth,
    requireRole(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.GRO),
    aiController.checkHealth.bind(aiController)
);

export default router;
