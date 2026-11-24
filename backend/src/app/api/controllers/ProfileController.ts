import { Request, Response, NextFunction } from 'express';
import { userService } from '../../services/UserService';

class ProfileController {
    async getProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const userId = req.user!.id;

            const user = await userService.getUserById(userId);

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

    async updateProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const userId = req.user!.id;
            const { firstName, lastName, mobile } = req.body;

            const user = await userService.updateProfile(userId, {
                firstName,
                lastName,
                mobile,
            });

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

    async getMyQueues(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const userId = req.user!.id;

            const queues = await userService.getUserQueues(userId);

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

export const profileController = new ProfileController();
