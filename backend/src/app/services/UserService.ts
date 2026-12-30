import crypto from 'crypto';
import { sequelize } from '../connections/database';
import { User, UserRole, UserStatus, Queue } from '../models';
import {
    userRepository,
    queueRepository,
    queueMemberRepository,
    sessionRepository,
    PaginatedResult,
    PaginationParams,
    UserFilterDto,
} from '../repositories';
import { NotFound, Conflict, BusinessError, Forbidden, BadRequest } from '../common/error';
import { cacheService } from './CacheService';
import { authService } from './AuthService';
import { notificationService } from './NotificationService';
import { env } from '../common/config';
import logger from '../common/logger';

export interface CreateUserDto {
    employeeId: string;
    email: string;
    firstName: string;
    lastName: string;
    role: UserRole;
    mobile?: string;
    department?: string;
}

export interface AcceptInvitationDto {
    token: string;
    password: string;
}

export interface UpdateUserDto {
    firstName?: string;
    lastName?: string;
    role?: UserRole;
    mobile?: string;
    status?: UserStatus;
}

export interface UpdateProfileDto {
    firstName?: string;
    lastName?: string;
    mobile?: string;
}

export interface UserResponse {
    id: string;
    employeeId: string;
    email: string;
    firstName: string;
    lastName: string;
    mobile: string | null;
    role: UserRole;
    status: UserStatus;
    avatarUrl: string | null;
    lastLoginAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}

class UserService {
    private generateInvitationToken(): string {
        return crypto.randomBytes(32).toString('hex');
    }

    private getInvitationExpiresAt(): Date {
        const expiresIn = 7 * 24 * 60 * 60 * 1000; // 7 days
        return new Date(Date.now() + expiresIn);
    }

    async createUser(dto: CreateUserDto, createdBy: string): Promise<UserResponse> {
        const existingByEmail = await userRepository.findByEmail(dto.email);
        if (existingByEmail) {
            throw new Conflict('Email already exists', 'AE-USER002');
        }

        const existingByEmployeeId = await userRepository.findByEmployeeId(dto.employeeId);
        if (existingByEmployeeId) {
            throw new Conflict('Employee ID already exists', 'AE-USER003');
        }

        if (dto.role === UserRole.GRO) {
            const activeGROs = await userRepository.findActiveByRole(UserRole.GRO);
            if (activeGROs.length > 0) {
                throw new BusinessError('Only one active GRO allowed', 'AE-USER009');
            }
        }

        const invitationToken = this.generateInvitationToken();
        const invitationExpiresAt = this.getInvitationExpiresAt();

        const user = await userRepository.create({
            employeeId: dto.employeeId,
            email: dto.email.toLowerCase(),
            firstName: dto.firstName,
            lastName: dto.lastName,
            passwordHash: null,
            role: dto.role,
            mobile: dto.mobile || null,
            status: UserStatus.PENDING_INVITATION,
            invitationToken,
            invitationExpiresAt,
        });

        logger.info({ userId: user.id, createdBy }, 'User created with invitation');

        // Fire and forget - don't block user creation on email
        this.sendInvitationEmail(user).catch((err) => {
            logger.error({ userId: user.id, error: err }, 'Failed to send invitation email');
        });

        return this.toUserResponse(user);
    }

    async acceptInvitation(dto: AcceptInvitationDto): Promise<UserResponse> {
        const user = await userRepository.findByInvitationToken(dto.token);
        if (!user) {
            throw new BadRequest('Invalid or expired invitation token', 'AE-USER011');
        }

        if (user.invitationExpiresAt && new Date() > user.invitationExpiresAt) {
            throw new BadRequest('Invitation has expired', 'AE-USER012');
        }

        if (user.status !== UserStatus.PENDING_INVITATION) {
            throw new BadRequest('Invitation already accepted', 'AE-USER013');
        }

        const passwordHash = await authService.hashPassword(dto.password);

        await userRepository.update(user.id, {
            passwordHash,
            status: UserStatus.ACTIVE,
            invitationToken: null,
            invitationExpiresAt: null,
        });

        const updatedUser = await userRepository.findById(user.id);
        logger.info({ userId: user.id }, 'User accepted invitation');

        // Invalidate cache if new active agent/GRO
        if (user.role === UserRole.AGENT || user.role === UserRole.GRO) {
            await cacheService.invalidateAvailableAgents();
        }

        return this.toUserResponse(updatedUser!);
    }

    async resendInvitation(userId: string, resentBy: string): Promise<void> {
        const user = await userRepository.findById(userId);
        if (!user) {
            throw new NotFound('User not found', 'AE-USER001');
        }

        if (user.status !== UserStatus.PENDING_INVITATION) {
            throw new BadRequest('User has already set their password', 'AE-USER014');
        }

        const invitationToken = this.generateInvitationToken();
        const invitationExpiresAt = this.getInvitationExpiresAt();

        await userRepository.update(userId, {
            invitationToken,
            invitationExpiresAt,
        });

        const updatedUser = await userRepository.findById(userId);
        logger.info({ userId, resentBy }, 'Invitation resent');

        // Fire and forget
        this.sendInvitationEmail(updatedUser!).catch((err) => {
            logger.error({ userId, error: err }, 'Failed to resend invitation email');
        });
    }

    private async sendInvitationEmail(user: User): Promise<void> {
        const invitationUrl = `${env.app.frontendUrl}/set-password?token=${user.invitationToken}`;

        try {
            await notificationService.sendEmailDirect({
                to: user.email,
                subject: 'Welcome to BNF Helpdesk - Set Your Password',
                body: `
                    <h2>Welcome to BNF Helpdesk, ${user.firstName}!</h2>
                    <p>Your account has been created with the following details:</p>
                    <ul>
                        <li><strong>Email:</strong> ${user.email}</li>
                        <li><strong>Employee ID:</strong> ${user.employeeId}</li>
                        <li><strong>Role:</strong> ${user.role}</li>
                    </ul>
                    <p>To complete your account setup, please click the link below to set your password:</p>
                    <p><a href="${invitationUrl}" style="display: inline-block; padding: 12px 24px; background-color: #0066FF; color: white; text-decoration: none; border-radius: 6px;">Set Your Password</a></p>
                    <p>Or copy and paste this link into your browser:</p>
                    <p>${invitationUrl}</p>
                    <p><strong>This link will expire in 7 days.</strong></p>
                    <p>If you did not expect this email, please contact your administrator.</p>
                    <br/>
                    <p>Best regards,<br/>BNF Helpdesk Team</p>
                `,
            });
            logger.info({ userId: user.id, email: user.email }, 'Invitation email sent');
        } catch (error) {
            logger.error({ userId: user.id, error }, 'Failed to send invitation email');
        }
    }

    async updateUser(userId: string, dto: UpdateUserDto, updatedBy: string): Promise<UserResponse> {
        const user = await userRepository.findById(userId);
        if (!user) {
            throw new NotFound('User not found', 'AE-USER001');
        }

        if (dto.role && dto.role === UserRole.GRO && user.role !== UserRole.GRO) {
            const activeGROs = await userRepository.findActiveByRole(UserRole.GRO);
            if (activeGROs.length > 0) {
                throw new BusinessError('Only one active GRO allowed', 'AE-USER009');
            }
        }

        const oldRole = user.role;
        const oldStatus = user.status;

        await userRepository.update(userId, {
            ...(dto.firstName && { firstName: dto.firstName }),
            ...(dto.lastName && { lastName: dto.lastName }),
            ...(dto.role && { role: dto.role }),
            ...(dto.mobile !== undefined && { mobile: dto.mobile || null }),
            ...(dto.status && { status: dto.status }),
        });

        const updatedUser = await userRepository.findById(userId);
        logger.info({ userId, updatedBy }, 'User updated');

        // Invalidate cache if role or status changed for agent/GRO
        const newRole = dto.role || oldRole;
        const newStatus = dto.status || oldStatus;
        const wasAgentOrGro = oldRole === UserRole.AGENT || oldRole === UserRole.GRO;
        const isAgentOrGro = newRole === UserRole.AGENT || newRole === UserRole.GRO;
        const statusChanged = dto.status && oldStatus !== newStatus;
        const roleChanged = dto.role && oldRole !== newRole;

        if ((wasAgentOrGro || isAgentOrGro) && (roleChanged || statusChanged)) {
            await cacheService.invalidateAvailableAgents();
        }

        return this.toUserResponse(updatedUser!);
    }

    async getUserById(userId: string): Promise<UserResponse> {
        const user = await userRepository.findById(userId);
        if (!user) {
            throw new NotFound('User not found', 'AE-USER001');
        }

        return this.toUserResponse(user);
    }

    async getUserByEmail(email: string): Promise<UserResponse> {
        const user = await userRepository.findByEmail(email);
        if (!user) {
            throw new NotFound('User not found', 'AE-USER001');
        }

        return this.toUserResponse(user);
    }

    async listUsers(
        filters: UserFilterDto,
        pagination: PaginationParams
    ): Promise<PaginatedResult<UserResponse>> {
        const result = await userRepository.findWithFilters(filters, pagination);

        return {
            ...result,
            data: result.data.map((user) => this.toUserResponse(user)),
        };
    }

    async listUsersByQueue(
        queueId: string,
        filters: Omit<UserFilterDto, 'queueId'>,
        pagination: PaginationParams
    ): Promise<PaginatedResult<UserResponse>> {
        const queue = await queueRepository.findById(queueId);
        if (!queue) {
            throw new NotFound('Queue not found', 'AE-USER010');
        }

        return this.listUsers({ ...filters, queueId }, pagination);
    }

    async activateUser(userId: string, activatedBy: string): Promise<void> {
        const user = await userRepository.findById(userId);
        if (!user) {
            throw new NotFound('User not found', 'AE-USER001');
        }

        if (user.role === UserRole.GRO && user.status !== UserStatus.ACTIVE) {
            const activeGROs = await userRepository.findActiveByRole(UserRole.GRO);
            if (activeGROs.length > 0) {
                throw new BusinessError('Only one active GRO allowed', 'AE-USER009');
            }
        }

        await userRepository.activate(userId);
        logger.info({ userId, activatedBy }, 'User activated');

        // Invalidate cache if agent/GRO is now active
        if (user.role === UserRole.AGENT || user.role === UserRole.GRO) {
            await cacheService.invalidateAvailableAgents();
        }
    }

    async deactivateUser(userId: string, deactivatedBy: string): Promise<void> {
        const user = await userRepository.findById(userId);
        if (!user) {
            throw new NotFound('User not found', 'AE-USER001');
        }

        if (userId === deactivatedBy) {
            throw new Forbidden('Cannot deactivate yourself', 'AE-USER005');
        }

        if (user.role === UserRole.ADMIN) {
            const activeAdmins = await userRepository.findActiveByRole(UserRole.ADMIN);
            if (activeAdmins.length <= 1) {
                throw new BusinessError('Cannot deactivate last admin', 'AE-USER004');
            }
        }

        const transaction = await sequelize.transaction();
        try {
            await userRepository.deactivate(userId, { transaction });
            await sessionRepository.revokeAllUserSessions(userId, { transaction });
            await transaction.commit();

            logger.info({ userId, deactivatedBy }, 'User deactivated');

            // Invalidate cache if agent/GRO is now inactive
            if (user.role === UserRole.AGENT || user.role === UserRole.GRO) {
                await cacheService.invalidateAvailableAgents();
            }
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async suspendUser(userId: string, suspendedBy: string): Promise<void> {
        const user = await userRepository.findById(userId);
        if (!user) {
            throw new NotFound('User not found', 'AE-USER001');
        }

        if (userId === suspendedBy) {
            throw new Forbidden('Cannot suspend yourself', 'AE-USER005');
        }

        if (user.role === UserRole.ADMIN) {
            const activeAdmins = await userRepository.findActiveByRole(UserRole.ADMIN);
            if (activeAdmins.length <= 1) {
                throw new BusinessError('Cannot suspend last admin', 'AE-USER004');
            }
        }

        const transaction = await sequelize.transaction();
        try {
            await userRepository.suspend(userId, { transaction });
            await sessionRepository.revokeAllUserSessions(userId, { transaction });
            await transaction.commit();

            logger.info({ userId, suspendedBy }, 'User suspended');
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async deleteUser(userId: string, deletedBy: string): Promise<void> {
        const user = await userRepository.findById(userId);
        if (!user) {
            throw new NotFound('User not found', 'AE-USER001');
        }

        if (userId === deletedBy) {
            throw new Forbidden('Cannot delete yourself', 'AE-USER005');
        }

        if (user.role === UserRole.ADMIN) {
            const activeAdmins = await userRepository.findActiveByRole(UserRole.ADMIN);
            if (activeAdmins.length <= 1) {
                throw new BusinessError('Cannot delete last admin', 'AE-USER004');
            }
        }

        const transaction = await sequelize.transaction();
        try {
            await sessionRepository.revokeAllUserSessions(userId, { transaction });
            await userRepository.delete(userId, { transaction });
            await transaction.commit();

            logger.info({ userId, deletedBy }, 'User deleted (soft)');

            // Invalidate cache if agent/GRO was deleted
            if (user.role === UserRole.AGENT || user.role === UserRole.GRO) {
                await cacheService.invalidateAvailableAgents();
            }
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async assignToQueue(userId: string, queueId: string, assignedBy: string): Promise<void> {
        const user = await userRepository.findById(userId);
        if (!user) {
            throw new NotFound('User not found', 'AE-USER001');
        }

        const queue = await queueRepository.findById(queueId);
        if (!queue) {
            throw new NotFound('Queue not found', 'AE-USER010');
        }

        const isMember = await queueMemberRepository.isMember(queueId, userId);
        if (isMember) {
            throw new Conflict('User already in queue', 'AE-USER006');
        }

        await queueMemberRepository.addMember(queueId, userId, assignedBy);
        logger.info({ userId, queueId, assignedBy }, 'User assigned to queue');
    }

    async removeFromQueue(userId: string, queueId: string, removedBy: string): Promise<void> {
        const user = await userRepository.findById(userId);
        if (!user) {
            throw new NotFound('User not found', 'AE-USER001');
        }

        const queue = await queueRepository.findById(queueId);
        if (!queue) {
            throw new NotFound('Queue not found', 'AE-USER010');
        }

        const isMember = await queueMemberRepository.isMember(queueId, userId);
        if (!isMember) {
            throw new NotFound('User not in queue', 'AE-USER007');
        }

        await queueMemberRepository.removeMember(queueId, userId);
        logger.info({ userId, queueId, removedBy }, 'User removed from queue');
    }

    async getUserQueues(userId: string): Promise<Queue[]> {
        const user = await userRepository.findById(userId);
        if (!user) {
            throw new NotFound('User not found', 'AE-USER001');
        }

        return userRepository.findQueuesByUser(userId);
    }

    async updateProfile(userId: string, dto: UpdateProfileDto): Promise<UserResponse> {
        const user = await userRepository.findById(userId);
        if (!user) {
            throw new NotFound('User not found', 'AE-USER001');
        }

        await userRepository.update(userId, {
            ...(dto.firstName && { firstName: dto.firstName }),
            ...(dto.lastName && { lastName: dto.lastName }),
            ...(dto.mobile !== undefined && { mobile: dto.mobile || null }),
        });

        const updatedUser = await userRepository.findById(userId);
        logger.info({ userId }, 'Profile updated');

        return this.toUserResponse(updatedUser!);
    }

    async canViewUser(
        viewerUserId: string,
        viewerRole: UserRole,
        targetUserId: string
    ): Promise<boolean> {
        if (viewerRole === UserRole.ADMIN || viewerRole === UserRole.GRO) {
            return true;
        }

        return viewerUserId === targetUserId;
    }

    async canManageQueue(userRole: UserRole, userId: string, queueId: string): Promise<boolean> {
        if (userRole === UserRole.ADMIN) {
            return true;
        }

        return false;
    }

    private toUserResponse(user: User): UserResponse {
        return {
            id: user.id,
            employeeId: user.employeeId,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            mobile: user.mobile,
            role: user.role,
            status: user.status,
            avatarUrl: user.avatarUrl,
            lastLoginAt: user.lastLoginAt,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt,
        };
    }
}

export const userService = new UserService();
