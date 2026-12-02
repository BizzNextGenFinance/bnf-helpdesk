import { Request, Response, NextFunction } from 'express';
import { categoryService } from '../../services/CategoryService';

class CategoryController {
    async createCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { code, name, description, parentId, defaultQueueId, isSensitive, sortOrder } =
                req.body;
            const createdBy = req.user!.id;

            const category = await categoryService.createCategory(
                { code, name, description, parentId, defaultQueueId, isSensitive, sortOrder },
                createdBy
            );

            res.status(201).json({
                success: true,
                data: category,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async listCategories(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { isActive, parentId, isSensitive, search } = req.query;

            const categories = await categoryService.listCategories({
                isActive: isActive as boolean | undefined,
                parentId: parentId as string | null | undefined,
                isSensitive: isSensitive as boolean | undefined,
                search: search as string,
            });

            res.status(200).json({
                success: true,
                data: categories,
                meta: {
                    timestamp: new Date().toISOString(),
                    count: categories.length,
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async getCategoryTree(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const tree = await categoryService.getCategoryTree();

            res.status(200).json({
                success: true,
                data: tree,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async getCategoryById(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;

            const category = await categoryService.getCategoryById(id);

            res.status(200).json({
                success: true,
                data: category,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async getCategoryByCode(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { code } = req.params;

            const category = await categoryService.getCategoryByCode(code);

            res.status(200).json({
                success: true,
                data: category,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async getCategoryPath(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;

            const path = await categoryService.getCategoryPath(id);

            res.status(200).json({
                success: true,
                data: path,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async updateCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const { name, description, defaultQueueId, isSensitive, sortOrder } = req.body;
            const updatedBy = req.user!.id;

            const category = await categoryService.updateCategory(
                id,
                { name, description, defaultQueueId, isSensitive, sortOrder },
                updatedBy
            );

            res.status(200).json({
                success: true,
                data: category,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async deleteCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const deletedBy = req.user!.id;

            await categoryService.deleteCategory(id, deletedBy);

            res.status(200).json({
                success: true,
                data: {
                    message: 'Category deleted successfully',
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async activateCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const activatedBy = req.user!.id;

            await categoryService.activateCategory(id, activatedBy);

            res.status(200).json({
                success: true,
                data: {
                    message: 'Category activated successfully',
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async deactivateCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const deactivatedBy = req.user!.id;

            await categoryService.deactivateCategory(id, deactivatedBy);

            res.status(200).json({
                success: true,
                data: {
                    message: 'Category deactivated successfully',
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async linkCategoryToQueue(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id, queueId } = req.params;
            const linkedBy = req.user!.id;

            await categoryService.linkCategoryToQueue(id, queueId, linkedBy);

            res.status(200).json({
                success: true,
                data: {
                    message: 'Category linked to queue successfully',
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async unlinkCategoryFromQueue(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const unlinkedBy = req.user!.id;

            await categoryService.unlinkCategoryFromQueue(id, unlinkedBy);

            res.status(200).json({
                success: true,
                data: {
                    message: 'Category unlinked from queue successfully',
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    // ─── Category Member Management ──────────────────────────────────────────────

    async getCategoryMembers(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;

            const members = await categoryService.getCategoryMembers(id);

            res.status(200).json({
                success: true,
                data: members,
                meta: {
                    timestamp: new Date().toISOString(),
                    count: members.length,
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async addCategoryMember(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const { userId } = req.body;
            const addedBy = req.user!.id;

            const member = await categoryService.addCategoryMember(id, userId, addedBy);

            res.status(201).json({
                success: true,
                data: member,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async removeCategoryMember(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id, userId } = req.params;
            const removedBy = req.user!.id;

            await categoryService.removeCategoryMember(id, userId, removedBy);

            res.status(200).json({
                success: true,
                data: {
                    message: 'Member removed from category successfully',
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async getAvailableAgentsForCategory(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const { id } = req.params;

            const agents = await categoryService.getAvailableAgentsForCategory(id);

            res.status(200).json({
                success: true,
                data: agents,
                meta: {
                    timestamp: new Date().toISOString(),
                    count: agents.length,
                },
            });
        } catch (error) {
            next(error);
        }
    }
}

export const categoryController = new CategoryController();
