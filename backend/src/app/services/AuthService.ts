import bcrypt from 'bcryptjs';
import { sequelize } from '../connections/database';
import { User, UserStatus } from '../models';
import { userRepository, sessionRepository, passwordResetTokenRepository } from '../repositories';
import { tokenService } from './TokenService';
import { Unauthorized, Forbidden, NotFound, BusinessError, BadRequest } from '../common/error';
import { AUTH_CONFIG } from '../common/constants';
import logger from '../common/logger';

export interface LoginDto {
    email: string;
    password: string;
    deviceInfo?: string;
    ipAddress?: string;
    userAgent?: string;
}

export interface LoginResult {
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
    user: {
        id: string;
        employeeId: string;
        email: string;
        firstName: string;
        lastName: string;
        role: string;
        avatarUrl: string | null;
    };
}

export interface RefreshResult {
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
}

export interface CurrentUserResult {
    id: string;
    employeeId: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
    status: string;
    avatarUrl: string | null;
    lastLoginAt: Date | null;
}

class AuthService {
    async login(dto: LoginDto): Promise<LoginResult> {
        const user = await userRepository.findByEmail(dto.email);

        if (!user) {
            throw new Unauthorized('Invalid email or password', 'AE-1001');
        }

        if (user.status === UserStatus.SUSPENDED) {
            throw new Forbidden(
                'Your account has been suspended. Please contact administrator.',
                'AE-1004'
            );
        }

        if (user.status === UserStatus.INACTIVE) {
            throw new Forbidden(
                'Your account is inactive. Please contact administrator.',
                'AE-1005'
            );
        }

        if (!user.passwordHash) {
            throw new Unauthorized(
                'Account setup incomplete. Please use your invitation link to set a password.',
                'AE-1006'
            );
        }

        const isValidPassword = await bcrypt.compare(dto.password, user.passwordHash);
        if (!isValidPassword) {
            throw new Unauthorized('Invalid email or password', 'AE-1001');
        }

        return this.createAuthSession(user, dto);
    }

    async refreshToken(refreshToken: string, ipAddress?: string): Promise<RefreshResult> {
        let decoded;
        try {
            decoded = tokenService.verifyRefreshToken(refreshToken);
        } catch {
            throw new Unauthorized('Invalid refresh token', 'AE-1003');
        }

        const session = await sessionRepository.findByRefreshToken(refreshToken);
        if (!session) {
            throw new Unauthorized('Session not found', 'AE-1003');
        }

        if (session.isRevoked) {
            await sessionRepository.revokeAllUserSessions(decoded.sub);
            throw new Unauthorized('Session has been revoked. Please login again.', 'AE-1003');
        }

        if (session.isExpired) {
            throw new Unauthorized('Session has expired. Please login again.', 'AE-1002');
        }

        const user = await userRepository.findById(decoded.sub);
        if (!user || user.status !== UserStatus.ACTIVE) {
            await sessionRepository.revokeSession(session.id);
            throw new Unauthorized('User account is no longer active', 'AE-1005');
        }

        const transaction = await sequelize.transaction();
        try {
            await sessionRepository.revokeSession(session.id, { transaction });

            const newSession = await sessionRepository.createSession(
                {
                    userId: user.id,
                    refreshToken: 'pending',
                    expiresAt: tokenService.getRefreshTokenExpiry(),
                    deviceInfo: session.deviceInfo || undefined,
                    ipAddress: ipAddress || session.ipAddress || undefined,
                    userAgent: session.userAgent || undefined,
                },
                { transaction }
            );

            const newRefreshToken = tokenService.generateRefreshToken({
                sub: user.id,
                sessionId: newSession.id,
            });

            await newSession.update({ refreshToken: newRefreshToken }, { transaction });

            const accessToken = tokenService.generateAccessToken({
                sub: user.id,
                email: user.email,
                role: user.role,
                name: user.fullName,
            });

            await transaction.commit();

            return {
                accessToken,
                refreshToken: newRefreshToken,
                expiresIn: tokenService.getAccessTokenExpirySeconds(),
            };
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async logout(userId: string, refreshToken: string): Promise<void> {
        const session = await sessionRepository.findByRefreshToken(refreshToken);

        if (session && session.userId === userId) {
            await sessionRepository.revokeSession(session.id);
        }

        await tokenService.blacklistToken(refreshToken);
    }

    async logoutAllSessions(userId: string, currentRefreshToken?: string): Promise<number> {
        if (currentRefreshToken) {
            const currentSession = await sessionRepository.findByRefreshToken(currentRefreshToken);
            if (currentSession) {
                return sessionRepository.revokeAllExceptCurrent(userId, currentSession.id);
            }
        }
        return sessionRepository.revokeAllUserSessions(userId);
    }

    async changePassword(userId: string, oldPassword: string, newPassword: string): Promise<void> {
        const user = await userRepository.findById(userId);
        if (!user) {
            throw new NotFound('User not found', 'AE-404');
        }

        if (!user.passwordHash) {
            throw new BadRequest(
                'Password not set. Please complete account setup first.',
                'AE-1002'
            );
        }

        const isValidPassword = await bcrypt.compare(oldPassword, user.passwordHash);
        if (!isValidPassword) {
            throw new BadRequest('Current password is incorrect', 'AE-1001');
        }

        if (oldPassword === newPassword) {
            throw new BadRequest('New password must be different from current password', 'AE-400');
        }

        const passwordHash = await bcrypt.hash(newPassword, AUTH_CONFIG.BCRYPT_ROUNDS);
        await userRepository.updatePassword(userId, passwordHash);

        await sessionRepository.revokeAllUserSessions(userId);

        logger.info({ userId }, 'Password changed successfully');
    }

    async forgotPassword(email: string): Promise<void> {
        const user = await userRepository.findByEmail(email);

        if (!user) {
            return;
        }

        if (user.status !== UserStatus.ACTIVE) {
            return;
        }

        const recentTokenCount = await passwordResetTokenRepository.countRecentTokens(user.id, 60);
        if (recentTokenCount >= AUTH_CONFIG.MAX_PASSWORD_RESET_REQUESTS_PER_HOUR) {
            throw new BusinessError(
                'Too many password reset requests. Please try again later.',
                'AE-429'
            );
        }

        await passwordResetTokenRepository.invalidatePreviousTokens(user.id);

        const rawToken = tokenService.generatePasswordResetToken();
        const hashedToken = tokenService.hashPasswordResetToken(rawToken);
        const expiresAt = new Date(
            Date.now() + AUTH_CONFIG.PASSWORD_RESET_EXPIRY_HOURS * 60 * 60 * 1000
        );

        await passwordResetTokenRepository.createToken({
            userId: user.id,
            token: hashedToken,
            expiresAt,
        });

        logger.info({ userId: user.id, email }, 'Password reset token generated');

        // TODO: Send email with rawToken (not hashedToken)
        // await emailService.sendPasswordResetEmail(user.email, rawToken);
    }

    async resetPassword(token: string, newPassword: string): Promise<void> {
        const hashedToken = tokenService.hashPasswordResetToken(token);
        const resetToken = await passwordResetTokenRepository.findValidByToken(hashedToken);

        if (!resetToken) {
            throw new BadRequest('Invalid or expired password reset token', 'AE-1003');
        }

        const user = await userRepository.findById(resetToken.userId);
        if (!user || user.status !== UserStatus.ACTIVE) {
            throw new BadRequest('Unable to reset password for this account', 'AE-400');
        }

        const passwordHash = await bcrypt.hash(newPassword, AUTH_CONFIG.BCRYPT_ROUNDS);

        const transaction = await sequelize.transaction();
        try {
            await userRepository.updatePassword(resetToken.userId, passwordHash);
            await passwordResetTokenRepository.markAsUsed(resetToken.id, { transaction });
            await sessionRepository.revokeAllUserSessions(resetToken.userId, { transaction });

            await transaction.commit();

            logger.info({ userId: resetToken.userId }, 'Password reset successfully');
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async getCurrentUser(userId: string): Promise<CurrentUserResult> {
        const user = await userRepository.findById(userId);
        if (!user) {
            throw new NotFound('User not found', 'AE-404');
        }

        return {
            id: user.id,
            employeeId: user.employeeId,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            role: user.role,
            status: user.status,
            avatarUrl: user.avatarUrl,
            lastLoginAt: user.lastLoginAt,
        };
    }

    async getActiveSessions(userId: string) {
        const sessions = await sessionRepository.findActiveByUserId(userId);
        return sessions.map((session) => ({
            id: session.id,
            deviceInfo: session.deviceInfo,
            ipAddress: session.ipAddress,
            createdAt: session.createdAt,
            lastUsedAt: session.lastUsedAt,
        }));
    }

    async revokeSession(userId: string, sessionId: string): Promise<boolean> {
        const session = await sessionRepository.findById(sessionId);
        if (!session || session.userId !== userId) {
            return false;
        }
        return sessionRepository.revokeSession(sessionId);
    }

    private async createAuthSession(user: User, dto: LoginDto): Promise<LoginResult> {
        const transaction = await sequelize.transaction();

        try {
            const session = await sessionRepository.createSession(
                {
                    userId: user.id,
                    refreshToken: 'pending',
                    expiresAt: tokenService.getRefreshTokenExpiry(),
                    deviceInfo: dto.deviceInfo,
                    ipAddress: dto.ipAddress,
                    userAgent: dto.userAgent,
                },
                { transaction }
            );

            const refreshToken = tokenService.generateRefreshToken({
                sub: user.id,
                sessionId: session.id,
            });

            await session.update({ refreshToken }, { transaction });

            const accessToken = tokenService.generateAccessToken({
                sub: user.id,
                email: user.email,
                role: user.role,
                name: user.fullName,
            });

            await userRepository.updateLastLogin(user.id, { transaction });

            await transaction.commit();

            return {
                accessToken,
                refreshToken,
                expiresIn: tokenService.getAccessTokenExpirySeconds(),
                user: {
                    id: user.id,
                    employeeId: user.employeeId,
                    email: user.email,
                    firstName: user.firstName,
                    lastName: user.lastName,
                    role: user.role,
                    avatarUrl: user.avatarUrl,
                },
            };
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async hashPassword(password: string): Promise<string> {
        return bcrypt.hash(password, AUTH_CONFIG.BCRYPT_ROUNDS);
    }
}

export const authService = new AuthService();
