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
import { NotFound, Conflict, BusinessError, Forbidden } from '../common/error';
import { authService } from './AuthService';
import logger from '../common/logger';

export interface CreateUserDto {
    employeeId: string;
    email: string;
    firstName: string;
    lastName: string;
    password: string;
    role: UserRole;
    mobile?: string;
    department?: string;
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

        const passwordHash = await authService.hashPassword(dto.password);

        const user = await userRepository.create({
            employeeId: dto.employeeId,
            email: dto.email.toLowerCase(),
            firstName: dto.firstName,
            lastName: dto.lastName,
            passwordHash,
            role: dto.role,
            mobile: dto.mobile || null,
            status: UserStatus.ACTIVE,
        });

        logger.info({ userId: user.id, createdBy }, 'User created');

        return this.toUserResponse(user);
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

        await userRepository.update(userId, {
            ...(dto.firstName && { firstName: dto.firstName }),
            ...(dto.lastName && { lastName: dto.lastName }),
            ...(dto.role && { role: dto.role }),
            ...(dto.mobile !== undefined && { mobile: dto.mobile || null }),
            ...(dto.status && { status: dto.status }),
        });

        const updatedUser = await userRepository.findById(userId);
        logger.info({ userId, updatedBy }, 'User updated');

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

        if (viewerRole === UserRole.SUPERVISOR) {
            const viewerQueues = await this.getUserQueues(viewerUserId);
            const targetQueues = await this.getUserQueues(targetUserId);

            const viewerQueueIds = new Set(viewerQueues.map((q) => q.id));
            return targetQueues.some((q) => viewerQueueIds.has(q.id));
        }

        return viewerUserId === targetUserId;
    }

    async canManageQueue(userRole: UserRole, userId: string, queueId: string): Promise<boolean> {
        if (userRole === UserRole.ADMIN) {
            return true;
        }

        if (userRole === UserRole.SUPERVISOR) {
            return queueMemberRepository.isMember(queueId, userId);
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
