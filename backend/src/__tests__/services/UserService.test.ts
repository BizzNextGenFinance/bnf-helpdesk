/* eslint-disable @typescript-eslint/no-explicit-any */
import { UserRole, UserStatus } from '../../app/models/enums';

// Mock the models to prevent sequelize initialization
jest.mock('../../app/models', () => ({
    User: jest.fn(),
    UserRole: {
        ADMIN: 'ADMIN',
        GRO: 'GRO',
        SUPERVISOR: 'SUPERVISOR',
        AGENT: 'AGENT',
    },
    UserStatus: {
        ACTIVE: 'ACTIVE',
        INACTIVE: 'INACTIVE',
        SUSPENDED: 'SUSPENDED',
    },
    Queue: jest.fn(),
}));

// Mock repositories
const mockUserRepository = {
    findByEmail: jest.fn(),
    findByEmployeeId: jest.fn(),
    findActiveByRole: jest.fn(),
    create: jest.fn(),
    findById: jest.fn(),
    update: jest.fn(),
    activate: jest.fn(),
    deactivate: jest.fn(),
    suspend: jest.fn(),
    delete: jest.fn(),
    findWithFilters: jest.fn(),
    findQueuesByUser: jest.fn(),
};

const mockQueueRepository = {
    findById: jest.fn(),
};

const mockQueueMemberRepository = {
    isMember: jest.fn(),
    addMember: jest.fn(),
    removeMember: jest.fn(),
    findQueuesByMember: jest.fn(),
};

const mockSessionRepository = {
    revokeAllUserSessions: jest.fn(),
};

jest.mock('../../app/repositories', () => ({
    userRepository: mockUserRepository,
    queueRepository: mockQueueRepository,
    queueMemberRepository: mockQueueMemberRepository,
    sessionRepository: mockSessionRepository,
}));

// Mock AuthService
const mockAuthService = {
    hashPassword: jest.fn(),
};

jest.mock('../../app/services/AuthService', () => ({
    authService: mockAuthService,
}));

// Now import the service under test
import { userService } from '../../app/services/UserService';
import { NotFound, Conflict, BusinessError, Forbidden } from '../../app/common/error';

// Test data
const mockUser = {
    id: 'user-123',
    employeeId: 'EMP001',
    email: 'test@example.com',
    firstName: 'John',
    lastName: 'Doe',
    mobile: null,
    role: UserRole.AGENT,
    status: UserStatus.ACTIVE,
    avatarUrl: null,
    lastLoginAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    passwordHash: 'hashed-password',
};

const mockAdmin = {
    ...mockUser,
    id: 'admin-123',
    employeeId: 'EMP000',
    email: 'admin@example.com',
    role: UserRole.ADMIN,
};

const mockQueue = {
    id: 'queue-123',
    code: 'GEN',
    name: 'General Queue',
    description: 'General support queue',
    isGroQueue: false,
    isActive: true,
};

describe('UserService', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('createUser', () => {
        it('should create user successfully', async () => {
            mockUserRepository.findByEmail.mockResolvedValue(null);
            mockUserRepository.findByEmployeeId.mockResolvedValue(null);
            mockUserRepository.findActiveByRole.mockResolvedValue([]);
            mockAuthService.hashPassword.mockResolvedValue('hashed-password');
            mockUserRepository.create.mockResolvedValue(mockUser);

            const result = await userService.createUser(
                {
                    employeeId: 'EMP001',
                    email: 'test@example.com',
                    firstName: 'John',
                    lastName: 'Doe',
                    password: 'Password@123',
                    role: UserRole.AGENT,
                },
                'admin-123'
            );

            expect(result.id).toBe('user-123');
            expect(result.email).toBe('test@example.com');
            expect(mockUserRepository.create).toHaveBeenCalled();
        });

        it('should throw error for duplicate email', async () => {
            mockUserRepository.findByEmail.mockResolvedValue(mockUser);

            await expect(
                userService.createUser(
                    {
                        employeeId: 'EMP002',
                        email: 'test@example.com',
                        firstName: 'Jane',
                        lastName: 'Doe',
                        password: 'Password@123',
                        role: UserRole.AGENT,
                    },
                    'admin-123'
                )
            ).rejects.toThrow(Conflict);
        });

        it('should throw error for duplicate employeeId', async () => {
            mockUserRepository.findByEmail.mockResolvedValue(null);
            mockUserRepository.findByEmployeeId.mockResolvedValue(mockUser);

            await expect(
                userService.createUser(
                    {
                        employeeId: 'EMP001',
                        email: 'different@example.com',
                        firstName: 'Jane',
                        lastName: 'Doe',
                        password: 'Password@123',
                        role: UserRole.AGENT,
                    },
                    'admin-123'
                )
            ).rejects.toThrow(Conflict);
        });

        it('should throw error when creating second GRO', async () => {
            const existingGRO = { ...mockUser, role: UserRole.GRO };
            mockUserRepository.findByEmail.mockResolvedValue(null);
            mockUserRepository.findByEmployeeId.mockResolvedValue(null);
            mockUserRepository.findActiveByRole.mockResolvedValue([existingGRO]);

            await expect(
                userService.createUser(
                    {
                        employeeId: 'EMP002',
                        email: 'gro@example.com',
                        firstName: 'GRO',
                        lastName: 'User',
                        password: 'Password@123',
                        role: UserRole.GRO,
                    },
                    'admin-123'
                )
            ).rejects.toThrow(BusinessError);
        });
    });

    describe('getUserById', () => {
        it('should return user successfully', async () => {
            mockUserRepository.findById.mockResolvedValue(mockUser);

            const result = await userService.getUserById('user-123');

            expect(result.id).toBe('user-123');
            expect(result.email).toBe('test@example.com');
        });

        it('should throw NotFound for non-existent user', async () => {
            mockUserRepository.findById.mockResolvedValue(null);

            await expect(userService.getUserById('non-existent')).rejects.toThrow(NotFound);
        });
    });

    describe('updateUser', () => {
        it('should update user successfully', async () => {
            const updatedUser = { ...mockUser, firstName: 'Updated' };
            mockUserRepository.findById
                .mockResolvedValueOnce(mockUser)
                .mockResolvedValueOnce(updatedUser);
            mockUserRepository.update.mockResolvedValue(undefined);

            await userService.updateUser('user-123', { firstName: 'Updated' }, 'admin-123');

            expect(mockUserRepository.update).toHaveBeenCalled();
        });

        it('should throw NotFound for non-existent user', async () => {
            mockUserRepository.findById.mockResolvedValue(null);

            await expect(
                userService.updateUser('non-existent', { firstName: 'Test' }, 'admin-123')
            ).rejects.toThrow(NotFound);
        });
    });

    describe('listUsers', () => {
        it('should list users with filters', async () => {
            const paginatedResult = {
                data: [mockUser],
                pagination: {
                    page: 1,
                    pageSize: 20,
                    totalItems: 1,
                    totalPages: 1,
                    hasNextPage: false,
                    hasPrevPage: false,
                },
            };
            mockUserRepository.findWithFilters.mockResolvedValue(paginatedResult);

            const result = await userService.listUsers(
                { role: UserRole.AGENT },
                { page: 1, pageSize: 20 }
            );

            expect(result.data.length).toBe(1);
            expect(result.pagination.totalItems).toBe(1);
        });

        it('should list users with pagination', async () => {
            const paginatedResult = {
                data: [mockUser],
                pagination: {
                    page: 2,
                    pageSize: 10,
                    totalItems: 50,
                    totalPages: 5,
                    hasNextPage: true,
                    hasPrevPage: true,
                },
            };
            mockUserRepository.findWithFilters.mockResolvedValue(paginatedResult);

            const result = await userService.listUsers({}, { page: 2, pageSize: 10 });

            expect(result.pagination.page).toBe(2);
            expect(result.pagination.totalPages).toBe(5);
        });
    });

    describe('deactivateUser', () => {
        it('should deactivate user successfully', async () => {
            mockUserRepository.findById.mockResolvedValue(mockUser);
            mockUserRepository.deactivate.mockResolvedValue(undefined);
            mockSessionRepository.revokeAllUserSessions.mockResolvedValue(1);

            await userService.deactivateUser('user-123', 'admin-123');

            expect(mockUserRepository.deactivate).toHaveBeenCalledWith(
                'user-123',
                expect.any(Object)
            );
            expect(mockSessionRepository.revokeAllUserSessions).toHaveBeenCalledWith(
                'user-123',
                expect.any(Object)
            );
        });

        it('should throw error when deactivating self', async () => {
            mockUserRepository.findById.mockResolvedValue(mockUser);

            await expect(userService.deactivateUser('user-123', 'user-123')).rejects.toThrow(
                Forbidden
            );
        });

        it('should throw error when deactivating last admin', async () => {
            mockUserRepository.findById.mockResolvedValue(mockAdmin);
            mockUserRepository.findActiveByRole.mockResolvedValue([mockAdmin]);

            await expect(userService.deactivateUser('admin-123', 'other-admin')).rejects.toThrow(
                BusinessError
            );
        });
    });

    describe('suspendUser', () => {
        it('should suspend user successfully', async () => {
            mockUserRepository.findById.mockResolvedValue(mockUser);
            mockUserRepository.suspend.mockResolvedValue(undefined);
            mockSessionRepository.revokeAllUserSessions.mockResolvedValue(1);

            await userService.suspendUser('user-123', 'admin-123');

            expect(mockUserRepository.suspend).toHaveBeenCalled();
        });
    });

    describe('assignToQueue', () => {
        it('should assign user to queue successfully', async () => {
            mockUserRepository.findById.mockResolvedValue(mockUser);
            mockQueueRepository.findById.mockResolvedValue(mockQueue);
            mockQueueMemberRepository.isMember.mockResolvedValue(false);
            mockQueueMemberRepository.addMember.mockResolvedValue({});

            await userService.assignToQueue('user-123', 'queue-123', 'admin-123');

            expect(mockQueueMemberRepository.addMember).toHaveBeenCalledWith(
                'queue-123',
                'user-123',
                'admin-123'
            );
        });

        it('should throw error when user already in queue', async () => {
            mockUserRepository.findById.mockResolvedValue(mockUser);
            mockQueueRepository.findById.mockResolvedValue(mockQueue);
            mockQueueMemberRepository.isMember.mockResolvedValue(true);

            await expect(
                userService.assignToQueue('user-123', 'queue-123', 'admin-123')
            ).rejects.toThrow(Conflict);
        });

        it('should throw error for non-existent queue', async () => {
            mockUserRepository.findById.mockResolvedValue(mockUser);
            mockQueueRepository.findById.mockResolvedValue(null);

            await expect(
                userService.assignToQueue('user-123', 'queue-123', 'admin-123')
            ).rejects.toThrow(NotFound);
        });
    });

    describe('removeFromQueue', () => {
        it('should remove user from queue successfully', async () => {
            mockUserRepository.findById.mockResolvedValue(mockUser);
            mockQueueRepository.findById.mockResolvedValue(mockQueue);
            mockQueueMemberRepository.isMember.mockResolvedValue(true);
            mockQueueMemberRepository.removeMember.mockResolvedValue(true);

            await userService.removeFromQueue('user-123', 'queue-123', 'admin-123');

            expect(mockQueueMemberRepository.removeMember).toHaveBeenCalledWith(
                'queue-123',
                'user-123'
            );
        });

        it('should throw error when user not in queue', async () => {
            mockUserRepository.findById.mockResolvedValue(mockUser);
            mockQueueRepository.findById.mockResolvedValue(mockQueue);
            mockQueueMemberRepository.isMember.mockResolvedValue(false);

            await expect(
                userService.removeFromQueue('user-123', 'queue-123', 'admin-123')
            ).rejects.toThrow(NotFound);
        });
    });

    describe('getUserQueues', () => {
        it('should return user queues', async () => {
            mockUserRepository.findById.mockResolvedValue(mockUser);
            mockUserRepository.findQueuesByUser.mockResolvedValue([mockQueue]);

            const result = await userService.getUserQueues('user-123');

            expect(result.length).toBe(1);
            expect(result[0].id).toBe('queue-123');
        });

        it('should throw NotFound for non-existent user', async () => {
            mockUserRepository.findById.mockResolvedValue(null);

            await expect(userService.getUserQueues('non-existent')).rejects.toThrow(NotFound);
        });
    });

    describe('updateProfile', () => {
        it('should update profile successfully', async () => {
            const updatedUser = { ...mockUser, firstName: 'Updated' };
            mockUserRepository.findById
                .mockResolvedValueOnce(mockUser)
                .mockResolvedValueOnce(updatedUser);
            mockUserRepository.update.mockResolvedValue(undefined);

            await userService.updateProfile('user-123', { firstName: 'Updated' });

            expect(mockUserRepository.update).toHaveBeenCalled();
        });
    });

    describe('canViewUser', () => {
        it('should allow admin to view any user', async () => {
            const result = await userService.canViewUser('admin-123', UserRole.ADMIN, 'user-123');
            expect(result).toBe(true);
        });

        it('should allow GRO to view any user', async () => {
            const result = await userService.canViewUser('gro-123', UserRole.GRO, 'user-123');
            expect(result).toBe(true);
        });

        it('should allow user to view themselves', async () => {
            mockUserRepository.findById.mockResolvedValue(mockUser);
            mockUserRepository.findQueuesByUser.mockResolvedValue([]);

            const result = await userService.canViewUser('user-123', UserRole.AGENT, 'user-123');
            expect(result).toBe(true);
        });

        it('should allow supervisor to view users in same queue', async () => {
            mockUserRepository.findById.mockResolvedValue(mockUser);
            mockUserRepository.findQueuesByUser.mockResolvedValue([mockQueue]);

            const result = await userService.canViewUser(
                'supervisor-123',
                UserRole.SUPERVISOR,
                'user-123'
            );
            expect(result).toBe(true);
        });
    });

    describe('canManageQueue', () => {
        it('should allow admin to manage any queue', async () => {
            const result = await userService.canManageQueue(
                UserRole.ADMIN,
                'admin-123',
                'queue-123'
            );
            expect(result).toBe(true);
        });

        it('should allow supervisor to manage their queue', async () => {
            mockQueueMemberRepository.isMember.mockResolvedValue(true);

            const result = await userService.canManageQueue(
                UserRole.SUPERVISOR,
                'supervisor-123',
                'queue-123'
            );
            expect(result).toBe(true);
        });

        it('should deny agent from managing queues', async () => {
            const result = await userService.canManageQueue(
                UserRole.AGENT,
                'agent-123',
                'queue-123'
            );
            expect(result).toBe(false);
        });
    });

    describe('deleteUser', () => {
        it('should soft delete user successfully', async () => {
            mockUserRepository.findById.mockResolvedValue(mockUser);
            mockSessionRepository.revokeAllUserSessions.mockResolvedValue(1);
            mockUserRepository.delete.mockResolvedValue(true);

            await userService.deleteUser('user-123', 'admin-123');

            expect(mockUserRepository.delete).toHaveBeenCalled();
            expect(mockSessionRepository.revokeAllUserSessions).toHaveBeenCalled();
        });

        it('should throw error when deleting self', async () => {
            mockUserRepository.findById.mockResolvedValue(mockUser);

            await expect(userService.deleteUser('user-123', 'user-123')).rejects.toThrow(Forbidden);
        });
    });
});
