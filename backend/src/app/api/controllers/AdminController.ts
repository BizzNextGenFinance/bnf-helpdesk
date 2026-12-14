import { Request, Response, NextFunction } from 'express';
import { adminService } from '../../services/AdminService';
import { systemSettingsService } from '../../services/SystemSettingsService';
import { auditLogRepository, systemSettingRepository } from '../../repositories';
import { AuditAction } from '../../models/enums';
import logger from '../../common/logger';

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

    async getAISettings(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const settings = await systemSettingsService.getAISettings();

            res.status(200).json({
                success: true,
                data: settings,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async toggleAI(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { enabled } = req.body;

            if (typeof enabled !== 'boolean') {
                res.status(400).json({
                    success: false,
                    error: {
                        code: 'VALIDATION_ERROR',
                        message: 'enabled must be a boolean',
                    },
                });
                return;
            }

            const previousState = await systemSettingsService.isAIEnabled();
            await systemSettingsService.setAIEnabled(enabled);

            // Get the setting record for audit log
            const setting = await systemSettingRepository.findByKey('AI_ENABLED');

            // Log the change for audit trail
            if (setting) {
                await auditLogRepository.create({
                    action: AuditAction.SETTING_CHANGE,
                    entityType: 'SYSTEM_SETTING',
                    entityId: setting.id,
                    description: `AI assistant ${enabled ? 'enabled' : 'disabled'} by admin`,
                    userId: req.user?.id || null,
                    oldValues: { aiEnabled: previousState },
                    newValues: { aiEnabled: enabled },
                    ipAddress: req.ip || null,
                    userAgent: req.get('user-agent') || null,
                });
            }

            logger.info(
                {
                    userId: req.user?.id,
                    previousState,
                    newState: enabled,
                },
                `AI ${enabled ? 'enabled' : 'disabled'} by admin`
            );

            res.status(200).json({
                success: true,
                data: {
                    aiEnabled: enabled,
                    message: enabled
                        ? 'AI assistant is now enabled. Customers will receive AI responses.'
                        : 'AI assistant is now disabled. All chats will be routed to human agents.',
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

export const adminController = new AdminController();
