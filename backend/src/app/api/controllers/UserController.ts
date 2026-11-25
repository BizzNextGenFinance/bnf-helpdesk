import { Request, Response, NextFunction } from 'express';
import { userService } from '../../services/UserService';
import { UserRole, UserStatus } from '../../models';
import { Forbidden } from '../../common/error';

class UserController {
    async createUser(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { employeeId, email, firstName, lastName, role, mobile } = req.body;
            const createdBy = req.user!.id;

            const user = await userService.createUser(
                { employeeId, email, firstName, lastName, role, mobile },
                createdBy
            );

            res.status(201).json({
                success: true,
                data: user,
                message: 'User created. An invitation email has been sent.',
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async acceptInvitation(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { token, password } = req.body;

            const user = await userService.acceptInvitation({ token, password });

            res.status(200).json({
                success: true,
                data: user,
                message: 'Password set successfully. You can now log in.',
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async resendInvitation(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const resentBy = req.user!.id;

            await userService.resendInvitation(id, resentBy);

            res.status(200).json({
                success: true,
                data: {
                    message: 'Invitation email resent successfully',
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async listUsers(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { role, status, queueId, search, page, pageSize } = req.query;
            const viewerRole = req.user!.role;
            const viewerId = req.user!.id;

            if (viewerRole === UserRole.AGENT) {
                throw new Forbidden('Insufficient permissions', 'AE-2001');
            }

            const paginationParams = {
                page: Number(page) || 1,
                pageSize: Number(pageSize) || 20,
            };

            let result;

            if (viewerRole === UserRole.SUPERVISOR) {
                const viewerQueues = await userService.getUserQueues(viewerId);
                if (viewerQueues.length === 0) {
                    result = {
                        data: [],
                        pagination: {
                            page: paginationParams.page,
                            pageSize: paginationParams.pageSize,
                            totalItems: 0,
                            totalPages: 0,
                            hasNextPage: false,
                            hasPrevPage: false,
                        },
                    };
                } else {
                    const targetQueueId = (queueId as string) || viewerQueues[0].id;
                    const canManage = await userService.canManageQueue(
                        viewerRole,
                        viewerId,
                        targetQueueId
                    );
                    if (!canManage) {
                        throw new Forbidden('Queue access denied', 'AE-2002');
                    }
                    result = await userService.listUsersByQueue(
                        targetQueueId,
                        {
                            role: role as UserRole,
                            status: status as UserStatus,
                            search: search as string,
                        },
                        paginationParams
                    );
                }
            } else {
                result = await userService.listUsers(
                    {
                        role: role as UserRole,
                        status: status as UserStatus,
                        queueId: queueId as string,
                        search: search as string,
                    },
                    paginationParams
                );
            }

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

    async getUserById(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const viewerRole = req.user!.role;
            const viewerId = req.user!.id;

            const canView = await userService.canViewUser(viewerId, viewerRole, id);
            if (!canView) {
                throw new Forbidden('Insufficient permissions', 'AE-2001');
            }

            const user = await userService.getUserById(id);

            res.status(200).json({
                success: true,
                data: user,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async updateUser(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const { firstName, lastName, role, mobile, status } = req.body;
            const updatedBy = req.user!.id;

            const user = await userService.updateUser(
                id,
                { firstName, lastName, role, mobile, status },
                updatedBy
            );

            res.status(200).json({
                success: true,
                data: user,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async deleteUser(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const deletedBy = req.user!.id;

            await userService.deleteUser(id, deletedBy);

            res.status(200).json({
                success: true,
                data: {
                    message: 'User deleted successfully',
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async activateUser(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const activatedBy = req.user!.id;

            await userService.activateUser(id, activatedBy);

            res.status(200).json({
                success: true,
                data: {
                    message: 'User activated successfully',
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async deactivateUser(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const deactivatedBy = req.user!.id;

            await userService.deactivateUser(id, deactivatedBy);

            res.status(200).json({
                success: true,
                data: {
                    message: 'User deactivated successfully',
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async suspendUser(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const suspendedBy = req.user!.id;

            await userService.suspendUser(id, suspendedBy);

            res.status(200).json({
                success: true,
                data: {
                    message: 'User suspended successfully',
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async assignToQueue(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id, queueId } = req.params;
            const assignedBy = req.user!.id;
            const viewerRole = req.user!.role;

            const canManage = await userService.canManageQueue(viewerRole, assignedBy, queueId);
            if (!canManage) {
                throw new Forbidden('Queue access denied', 'AE-2002');
            }

            await userService.assignToQueue(id, queueId, assignedBy);

            res.status(200).json({
                success: true,
                data: {
                    message: 'User assigned to queue successfully',
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async removeFromQueue(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id, queueId } = req.params;
            const removedBy = req.user!.id;
            const viewerRole = req.user!.role;

            const canManage = await userService.canManageQueue(viewerRole, removedBy, queueId);
            if (!canManage) {
                throw new Forbidden('Queue access denied', 'AE-2002');
            }

            await userService.removeFromQueue(id, queueId, removedBy);

            res.status(200).json({
                success: true,
                data: {
                    message: 'User removed from queue successfully',
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async getUserQueues(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const viewerRole = req.user!.role;
            const viewerId = req.user!.id;

            const canView = await userService.canViewUser(viewerId, viewerRole, id);
            if (!canView) {
                throw new Forbidden('Insufficient permissions', 'AE-2001');
            }

            const queues = await userService.getUserQueues(id);

            res.status(200).json({
                success: true,
                data: queues.map((q) => ({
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
        } catch (error) {
            next(error);
        }
    }
}

export const userController = new UserController();
