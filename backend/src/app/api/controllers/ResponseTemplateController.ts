import { Request, Response, NextFunction } from 'express';
import { responseTemplateRepository } from '../../repositories';
import { ResponseTemplateType } from '../../models/ResponseTemplate';

class ResponseTemplateController {
    async listResponseTemplates(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { type, categoryId } = req.query;

            const templates = await responseTemplateRepository.findWithFilters({
                type: type as ResponseTemplateType | undefined,
                categoryId: categoryId as string | undefined,
                isActive: true,
            });

            res.status(200).json({
                success: true,
                data: templates.map((t) => ({
                    id: t.id,
                    code: t.code,
                    name: t.name,
                    content: t.content,
                    type: t.type,
                    categoryId: t.categoryId,
                    tags: t.tags,
                })),
                meta: {
                    timestamp: new Date().toISOString(),
                    count: templates.length,
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async getResponseTemplateById(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;

            const template = await responseTemplateRepository.findById(id);

            if (!template) {
                res.status(404).json({
                    success: false,
                    error: {
                        code: 'AE-TPL001',
                        message: 'Response template not found',
                    },
                });
                return;
            }

            res.status(200).json({
                success: true,
                data: {
                    id: template.id,
                    code: template.code,
                    name: template.name,
                    content: template.content,
                    type: template.type,
                    categoryId: template.categoryId,
                    tags: template.tags,
                    isActive: template.isActive,
                    sortOrder: template.sortOrder,
                    createdAt: template.createdAt,
                    updatedAt: template.updatedAt,
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }
}

export const responseTemplateController = new ResponseTemplateController();
