import { Request, Response, NextFunction } from 'express';
import { adminService } from '../../services/AdminService';

class AdminController {
    async getDashboard(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const stats = await adminService.getDashboardStats();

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
}

export const adminController = new AdminController();
