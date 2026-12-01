import { Request, Response, NextFunction } from 'express';
import { aiService, AIContext } from '../../services/AIService';
import { env } from '../../common/config';
import { BusinessError } from '../../common/error';
import logger from '../../common/logger';

class AIController {
    async classifyIntent(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { message, context } = req.body;

            const result = await aiService.classifyIntent(message, context);

            logger.info(
                { intent: result.intent, confidence: result.confidence, userId: req.user?.id },
                'Intent classified'
            );

            res.status(200).json({
                success: true,
                data: result,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async generateResponse(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const {
                sessionId,
                conversationId,
                isAuthenticated,
                customerId,
                customerName,
                customerMobile,
                message,
                channel,
                conversationHistory,
                loanDetails,
                caseHistory,
            } = req.body;

            const context: AIContext = {
                sessionId: sessionId || `api_${Date.now()}`,
                conversationId: conversationId || `conv_${Date.now()}`,
                isAuthenticated: isAuthenticated ?? !!customerId,
                customerId,
                customerName,
                customerMobile,
                message,
                channel: channel || 'API',
                conversationHistory: conversationHistory?.map(
                    (msg: { role: string; content: string; timestamp: string | Date }) => ({
                        ...msg,
                        timestamp: new Date(msg.timestamp),
                    })
                ),
                loanDetails,
                caseHistory: caseHistory?.map(
                    (c: {
                        caseNumber: string;
                        subject: string;
                        status: string;
                        createdAt: string | Date;
                        categoryName?: string;
                    }) => ({
                        ...c,
                        createdAt: new Date(c.createdAt),
                    })
                ),
            };

            const result = await aiService.generateResponse(context);

            if (result.confidence < env.ai.confidenceThreshold && !result.requiresHumanReview) {
                logger.warn(
                    { confidence: result.confidence, threshold: env.ai.confidenceThreshold },
                    'AI response below confidence threshold'
                );
            }

            logger.info(
                {
                    confidence: result.confidence,
                    requiresHumanReview: result.requiresHumanReview,
                    userId: req.user?.id,
                },
                'AI response generated'
            );

            res.status(200).json({
                success: true,
                data: result,
                meta: {
                    timestamp: new Date().toISOString(),
                    confidenceThreshold: env.ai.confidenceThreshold,
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async suggestCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { message } = req.body;

            const result = await aiService.suggestCategory(message);

            logger.info(
                {
                    categoryId: result.categoryId,
                    confidence: result.confidence,
                    userId: req.user?.id,
                },
                'Category suggested'
            );

            res.status(200).json({
                success: true,
                data: result,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async analyzeSentiment(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { message } = req.body;

            const result = await aiService.analyzeSentiment(message);

            logger.info(
                {
                    sentiment: result.sentiment,
                    urgencyLevel: result.urgencyLevel,
                    userId: req.user?.id,
                },
                'Sentiment analyzed'
            );

            res.status(200).json({
                success: true,
                data: result,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async suggestAgentResponse(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { caseId, context } = req.body;

            const result = await aiService.suggestAgentResponse(caseId, context);

            logger.info(
                { caseId, suggestionsCount: result.suggestions.length, userId: req.user?.id },
                'Agent response suggestions generated'
            );

            res.status(200).json({
                success: true,
                data: result,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async searchKnowledgeBase(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { query, limit } = req.query;

            if (!query || typeof query !== 'string') {
                throw new BusinessError('Search query is required', 'AE-AI004');
            }

            const parsedLimit = limit ? parseInt(limit as string, 10) : 5;
            const results = await aiService.searchKnowledgeBase(query, parsedLimit);

            logger.info(
                { query, resultsCount: results.length, userId: req.user?.id },
                'Knowledge base searched'
            );

            res.status(200).json({
                success: true,
                data: results,
                meta: {
                    timestamp: new Date().toISOString(),
                    query,
                    count: results.length,
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async checkHealth(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const result = await aiService.checkHealth();

            const statusCode =
                result.status === 'healthy' ? 200 : result.status === 'degraded' ? 200 : 503;

            res.status(statusCode).json({
                success: result.status !== 'unavailable',
                data: result,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }
}

export const aiController = new AIController();
