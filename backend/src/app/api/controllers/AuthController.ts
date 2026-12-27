import { Request, Response, NextFunction } from 'express';
import { authService } from '../../services/AuthService';
import { env } from '../../common/config';

const getCookieOptions = (type: 'access' | 'refresh') => {
    const tokenConfig = type === 'access' ? env.cookie.accessToken : env.cookie.refreshToken;
    return {
        ...env.cookie.options,
        secure: env.isProduction,
        path: tokenConfig.path,
        maxAge: tokenConfig.maxAge,
    };
};

class AuthController {
    async login(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { email, password } = req.body;

            const result = await authService.login({
                email,
                password,
                deviceInfo: req.headers['x-device-info'] as string,
                ipAddress: req.ip || req.socket.remoteAddress,
                userAgent: req.headers['user-agent'],
            });

            // Set both tokens as HTTP-only cookies
            res.cookie(env.cookie.accessToken.name, result.accessToken, getCookieOptions('access'));
            res.cookie(
                env.cookie.refreshToken.name,
                result.refreshToken,
                getCookieOptions('refresh')
            );

            res.status(200).json({
                success: true,
                data: {
                    user: result.user,
                    accessToken: result.accessToken,
                    refreshToken: result.refreshToken,
                    expiresIn: result.expiresIn,
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const refreshToken =
                req.cookies?.[env.cookie.refreshToken.name] || req.body?.refreshToken;

            if (!refreshToken) {
                res.status(401).json({
                    success: false,
                    error: {
                        code: 'AE-1003',
                        message: 'Refresh token is required',
                    },
                    meta: {
                        timestamp: new Date().toISOString(),
                    },
                });
                return;
            }

            const result = await authService.refreshToken(
                refreshToken,
                req.ip || req.socket.remoteAddress
            );

            // Set both tokens as HTTP-only cookies
            res.cookie(env.cookie.accessToken.name, result.accessToken, getCookieOptions('access'));
            res.cookie(
                env.cookie.refreshToken.name,
                result.refreshToken,
                getCookieOptions('refresh')
            );

            res.status(200).json({
                success: true,
                data: {
                    accessToken: result.accessToken,
                    refreshToken: result.refreshToken,
                    expiresIn: result.expiresIn,
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const refreshToken =
                req.cookies?.[env.cookie.refreshToken.name] || req.body?.refreshToken;
            const userId = req.user?.id;

            if (userId && refreshToken) {
                await authService.logout(userId, refreshToken);
            }

            res.clearCookie(env.cookie.accessToken.name, { path: env.cookie.accessToken.path });
            res.clearCookie(env.cookie.refreshToken.name, { path: env.cookie.refreshToken.path });

            res.status(200).json({
                success: true,
                data: {
                    message: 'Logged out successfully',
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async logoutAll(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const userId = req.user!.id;
            const refreshToken = req.cookies?.[env.cookie.refreshToken.name];

            const count = await authService.logoutAllSessions(userId, refreshToken);

            res.clearCookie(env.cookie.accessToken.name, { path: env.cookie.accessToken.path });
            res.clearCookie(env.cookie.refreshToken.name, { path: env.cookie.refreshToken.path });

            res.status(200).json({
                success: true,
                data: {
                    message: 'Logged out from all sessions',
                    sessionsRevoked: count,
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async me(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const userId = req.user!.id;
            const user = await authService.getCurrentUser(userId);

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

    async changePassword(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const userId = req.user!.id;
            const { currentPassword, newPassword } = req.body;

            await authService.changePassword(userId, currentPassword, newPassword);

            res.clearCookie(env.cookie.accessToken.name, { path: env.cookie.accessToken.path });
            res.clearCookie(env.cookie.refreshToken.name, { path: env.cookie.refreshToken.path });

            res.status(200).json({
                success: true,
                data: {
                    message: 'Password changed successfully. Please login again.',
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async forgotPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { email } = req.body;

            await authService.forgotPassword(email);

            res.status(200).json({
                success: true,
                data: {
                    message:
                        'If an account exists with this email, a password reset link has been sent.',
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { token, newPassword } = req.body;

            await authService.resetPassword(token, newPassword);

            res.status(200).json({
                success: true,
                data: {
                    message:
                        'Password has been reset successfully. Please login with your new password.',
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async getSessions(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const userId = req.user!.id;
            const sessions = await authService.getActiveSessions(userId);

            res.status(200).json({
                success: true,
                data: sessions,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async revokeSession(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const userId = req.user!.id;
            const { sessionId } = req.params;

            const revoked = await authService.revokeSession(userId, sessionId);

            if (!revoked) {
                res.status(404).json({
                    success: false,
                    error: {
                        code: 'AE-404',
                        message: 'Session not found',
                    },
                    meta: {
                        timestamp: new Date().toISOString(),
                    },
                });
                return;
            }

            res.status(200).json({
                success: true,
                data: {
                    message: 'Session revoked successfully',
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

export const authController = new AuthController();
