import { Router, Request, Response } from 'express';
import { env } from '../../common/config';
import healthRoutes from './health.route';
import authRoutes from './auth.route';
import userRoutes from './user.route';
import profileRoutes from './profile.route';
import queueRoutes from './queue.route';
import categoryRoutes from './category.route';
import caseRoutes from './case.route';
import aiRoutes from './ai.route';
import templateRoutes from './template.route';
import attachmentRoutes from './attachment.route';
import knowledgeRoutes from './knowledge.route';
import customerRoutes from './customer.route';
import adminRoutes from './admin.route';
import synoriqRoutes from './synoriq.route';
import analyticsRoutes from './analytics.route';
import executiveRoutes from './executive.route';

const router = Router();

router.use(healthRoutes);

router.get(`/api/${env.apiVersion}`, (req: Request, res: Response) => {
    res.json({
        success: true,
        data: {
            message: 'BNF Helpdesk API',
            version: env.apiVersion,
            documentation: `/api/${env.apiVersion}/docs`,
        },
    });
});

// Internal API routes (require authentication)
router.use(`/api/${env.apiVersion}/auth`, authRoutes);
router.use(`/api/${env.apiVersion}/users`, userRoutes);
router.use(`/api/${env.apiVersion}/profile`, profileRoutes);
router.use(`/api/${env.apiVersion}/queues`, queueRoutes);
router.use(`/api/${env.apiVersion}/categories`, categoryRoutes);
router.use(`/api/${env.apiVersion}/cases`, caseRoutes);
router.use(`/api/${env.apiVersion}/ai`, aiRoutes);
router.use(`/api/${env.apiVersion}/templates`, templateRoutes);
router.use(`/api/${env.apiVersion}/attachments`, attachmentRoutes);
router.use(`/api/${env.apiVersion}/knowledge`, knowledgeRoutes);
router.use(`/api/${env.apiVersion}/admin`, adminRoutes);
router.use(`/api/${env.apiVersion}/synoriq`, synoriqRoutes);
router.use(`/api/${env.apiVersion}/analytics`, analyticsRoutes);
router.use(`/api/${env.apiVersion}/executive`, executiveRoutes);

// Customer-facing API routes (no authentication required)
router.use(`/api/${env.apiVersion}/customer/chat`, customerRoutes);

export default router;
