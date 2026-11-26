import { Request, Response, NextFunction } from 'express';
import { queueService } from '../../services/QueueService';
import { userService } from '../../services/UserService';
import { UserRole } from '../../models';
import { Forbidden } from '../../common/error';

class QueueController {
    async createQueue(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { code, name, description, isGroQueue } = req.body;
            const createdBy = req.user!.id;

            const queue = await queueService.createQueue(
                { code, name, description, isGroQueue },
                createdBy
            );

            res.status(201).json({
                success: true,
                data: queue,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async listQueues(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { isActive, isGroQueue, search, page, pageSize } = req.query;
            const viewerRole = req.user!.role;
            const viewerId = req.user!.id;

            if (viewerRole === UserRole.AGENT) {
                const userQueues = await userService.getUserQueues(viewerId);

                res.status(200).json({
                    success: true,
                    data: userQueues.map((q) => ({
                        id: q.id,
                        code: q.code,
                        name: q.name,
                        description: q.description,
                        isGroQueue: q.isGroQueue,
                        isActive: q.isActive,
                    })),
                    meta: {
                        timestamp: new Date().toISOString(),
                    },
                });
                return;
            }

            const result = await queueService.listQueues(
                {
                    isActive: isActive as boolean | undefined,
                    isGroQueue: isGroQueue as boolean | undefined,
                    search: search as string,
                },
                {
                    page: Number(page) || 1,
                    pageSize: Number(pageSize) || 20,
                }
            );

            res.status(200).json({
                success: true,
                data: result.data,
                meta: {
                    timestamp: new Date().toISOString(),
                    pagination: {
                        page: result.pagination.page,
                        pageSize: result.pagination.pageSize,
                        total: result.pagination.totalItems,
                        totalPages: result.pagination.totalPages,
                    },
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async getQueueById(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;

            const queue = await queueService.getQueueDetailsAsync(id);

            res.status(200).json({
                success: true,
                data: queue,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async updateQueue(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const { name, description } = req.body;
            const updatedBy = req.user!.id;

            const queue = await queueService.updateQueue(id, { name, description }, updatedBy);

            res.status(200).json({
                success: true,
                data: queue,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async deleteQueue(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const deletedBy = req.user!.id;

            await queueService.deleteQueue(id, deletedBy);

            res.status(200).json({
                success: true,
                data: {
                    message: 'Queue deleted successfully',
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async activateQueue(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const activatedBy = req.user!.id;

            await queueService.activateQueue(id, activatedBy);

            res.status(200).json({
                success: true,
                data: {
                    message: 'Queue activated successfully',
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async deactivateQueue(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const deactivatedBy = req.user!.id;

            await queueService.deactivateQueue(id, deactivatedBy);

            res.status(200).json({
                success: true,
                data: {
                    message: 'Queue deactivated successfully',
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async getQueueMembers(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const viewerRole = req.user!.role;
            const viewerId = req.user!.id;

            if (viewerRole === UserRole.SUPERVISOR) {
                const canManage = await userService.canManageQueue(viewerRole, viewerId, id);
                if (!canManage) {
                    throw new Forbidden('Queue access denied', 'AE-2002');
                }
            }

            const members = await queueService.getQueueMembers(id);

            res.status(200).json({
                success: true,
                data: members.map((m) => ({
                    id: m.id,
                    employeeId: m.employeeId,
                    email: m.email,
                    firstName: m.firstName,
                    lastName: m.lastName,
                    role: m.role,
                    status: m.status,
                })),
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async getQueueStats(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const viewerRole = req.user!.role;
            const viewerId = req.user!.id;

            if (viewerRole === UserRole.AGENT) {
                throw new Forbidden('Insufficient permissions', 'AE-2001');
            }

            if (viewerRole === UserRole.SUPERVISOR) {
                const canManage = await userService.canManageQueue(viewerRole, viewerId, id);
                if (!canManage) {
                    throw new Forbidden('Queue access denied', 'AE-2002');
                }
            }

            const stats = await queueService.getQueueStats(id);

            res.status(200).json({
                success: true,
                data: stats,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async setDefaultQueue(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const setBy = req.user!.id;

            await queueService.setDefaultQueue(id, setBy);

            res.status(200).json({
                success: true,
                data: { message: 'Default queue set successfully' },
                meta: { timestamp: new Date().toISOString() },
            });
        } catch (error) {
            next(error);
        }
    }

    async getQueueCategories(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const categories = await queueService.getQueueCategoriesAsync(id);
            res.status(200).json({
                success: true,
                data: categories,
                meta: { timestamp: new Date().toISOString() },
            });
        } catch (error) {
            next(error);
        }
    }

    async assignCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id, categoryId } = req.params;
            await queueService.assignCategoryAsync(id, categoryId);
            res.status(200).json({
                success: true,
                data: { message: 'Category assigned successfully' },
                meta: { timestamp: new Date().toISOString() },
            });
        } catch (error) {
            next(error);
        }
    }

    async removeCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id, categoryId } = req.params;
            await queueService.removeCategoryAsync(id, categoryId);
            res.status(200).json({
                success: true,
                data: { message: 'Category removed successfully' },
                meta: { timestamp: new Date().toISOString() },
            });
        } catch (error) {
            next(error);
        }
    }

    async addMember(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id, userId } = req.params;
            const addedBy = req.user!.id;
            await queueService.addMemberAsync(id, userId, addedBy);
            res.status(200).json({
                success: true,
                data: { message: 'Member added successfully' },
                meta: { timestamp: new Date().toISOString() },
            });
        } catch (error) {
            next(error);
        }
    }

    async removeMember(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id, userId } = req.params;
            await queueService.removeMemberAsync(id, userId);
            res.status(200).json({
                success: true,
                data: { message: 'Member removed successfully' },
                meta: { timestamp: new Date().toISOString() },
            });
        } catch (error) {
            next(error);
        }
    }
}

export const queueController = new QueueController();
