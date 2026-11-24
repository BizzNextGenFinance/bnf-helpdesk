/* eslint-disable @typescript-eslint/no-explicit-any */

jest.mock('../../app/models', () => ({
    Queue: {
        findAndCountAll: jest.fn(),
    },
    User: jest.fn(),
    Case: {
        count: jest.fn(),
    },
    CaseStatus: {
        NEW: 'NEW',
        ACKNOWLEDGED: 'ACKNOWLEDGED',
        ASSIGNED: 'ASSIGNED',
        IN_PROGRESS: 'IN_PROGRESS',
        AWAIT_CUSTOMER: 'AWAIT_CUSTOMER',
        AWAIT_INTERNAL: 'AWAIT_INTERNAL',
        AWAIT_EXTERNAL: 'AWAIT_EXTERNAL',
        PENDING_APPROVAL: 'PENDING_APPROVAL',
        ESCALATED: 'ESCALATED',
        RESOLVED: 'RESOLVED',
        CLOSED: 'CLOSED',
        REOPENED: 'REOPENED',
        WITHDRAWN: 'WITHDRAWN',
    },
    SettingDataType: {
        STRING: 'STRING',
        NUMBER: 'NUMBER',
        BOOLEAN: 'BOOLEAN',
        JSON: 'JSON',
    },
}));

const mockQueueRepository = {
    findById: jest.fn(),
    findByCode: jest.fn(),
    findGroQueue: jest.fn(),
    findActive: jest.fn(),
    findWithFilters: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
};

const mockQueueMemberRepository = {
    findMembersByQueue: jest.fn(),
    count: jest.fn(),
};

const mockCaseRepository = {
    countByQueue: jest.fn(),
    countByQueueSince: jest.fn(),
};

const mockSystemSettingRepository = {
    findByKey: jest.fn(),
    update: jest.fn(),
    create: jest.fn(),
};

jest.mock('../../app/repositories', () => ({
    queueRepository: mockQueueRepository,
    queueMemberRepository: mockQueueMemberRepository,
    caseRepository: mockCaseRepository,
    systemSettingRepository: mockSystemSettingRepository,
}));

import { queueService } from '../../app/services/QueueService';
import { NotFound, Conflict, BusinessError } from '../../app/common/error';

const mockQueue = {
    id: 'queue-123',
    code: 'GEN',
    name: 'General Queue',
    description: 'General support queue',
    isGroQueue: false,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
};

const mockGroQueue = {
    ...mockQueue,
    id: 'queue-gro',
    code: 'GRO',
    name: 'GRO Queue',
    isGroQueue: true,
};

const mockMember = {
    id: 'user-123',
    employeeId: 'EMP001',
    email: 'agent@example.com',
    firstName: 'John',
    lastName: 'Doe',
    role: 'AGENT',
    status: 'ACTIVE',
};

describe('QueueService', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockSystemSettingRepository.findByKey.mockResolvedValue(null);
        mockQueueMemberRepository.count.mockResolvedValue(0);
    });

    describe('createQueue', () => {
        it('should create queue successfully', async () => {
            mockQueueRepository.findByCode.mockResolvedValue(null);
            mockQueueRepository.findGroQueue.mockResolvedValue(null);
            mockQueueRepository.create.mockResolvedValue(mockQueue);

            const result = await queueService.createQueue(
                { code: 'GEN', name: 'General Queue', description: 'General support queue' },
                'admin-123'
            );

            expect(result.id).toBe('queue-123');
            expect(result.code).toBe('GEN');
            expect(mockQueueRepository.create).toHaveBeenCalledWith({
                code: 'GEN',
                name: 'General Queue',
                description: 'General support queue',
                isGroQueue: false,
            });
        });

        it('should throw error for duplicate code', async () => {
            mockQueueRepository.findByCode.mockResolvedValue(mockQueue);

            await expect(
                queueService.createQueue({ code: 'GEN', name: 'General Queue' }, 'admin-123')
            ).rejects.toThrow(Conflict);
        });

        it('should throw error if GRO queue already exists', async () => {
            mockQueueRepository.findByCode.mockResolvedValue(null);
            mockQueueRepository.findGroQueue.mockResolvedValue(mockGroQueue);

            await expect(
                queueService.createQueue(
                    { code: 'GRO2', name: 'Another GRO', isGroQueue: true },
                    'admin-123'
                )
            ).rejects.toThrow(Conflict);
        });

        it('should allow creating GRO queue if none exists', async () => {
            mockQueueRepository.findByCode.mockResolvedValue(null);
            mockQueueRepository.findGroQueue.mockResolvedValue(null);
            mockQueueRepository.create.mockResolvedValue(mockGroQueue);

            const result = await queueService.createQueue(
                { code: 'GRO', name: 'GRO Queue', isGroQueue: true },
                'admin-123'
            );

            expect(result.isGroQueue).toBe(true);
        });
    });

    describe('updateQueue', () => {
        it('should update queue successfully', async () => {
            mockQueueRepository.findById.mockResolvedValue(mockQueue);
            mockQueueRepository.update.mockResolvedValue(undefined);

            const updatedQueue = { ...mockQueue, name: 'Updated Queue' };
            mockQueueRepository.findById
                .mockResolvedValueOnce(mockQueue)
                .mockResolvedValueOnce(updatedQueue);

            const result = await queueService.updateQueue(
                'queue-123',
                { name: 'Updated Queue' },
                'admin-123'
            );

            expect(result.name).toBe('Updated Queue');
            expect(mockQueueRepository.update).toHaveBeenCalledWith('queue-123', {
                name: 'Updated Queue',
            });
        });

        it('should throw error if queue not found', async () => {
            mockQueueRepository.findById.mockResolvedValue(null);

            await expect(
                queueService.updateQueue('nonexistent', { name: 'Updated' }, 'admin-123')
            ).rejects.toThrow(NotFound);
        });
    });

    describe('getQueueById', () => {
        it('should return queue by ID', async () => {
            mockQueueRepository.findById.mockResolvedValue(mockQueue);

            const result = await queueService.getQueueById('queue-123');

            expect(result.id).toBe('queue-123');
            expect(result.code).toBe('GEN');
        });

        it('should throw error if queue not found', async () => {
            mockQueueRepository.findById.mockResolvedValue(null);

            await expect(queueService.getQueueById('nonexistent')).rejects.toThrow(NotFound);
        });
    });

    describe('listQueues', () => {
        it('should return paginated list of queues', async () => {
            mockQueueRepository.findWithFilters.mockResolvedValue({
                data: [mockQueue, { ...mockQueue, id: 'queue-456', code: 'LOAN' }],
                pagination: {
                    page: 1,
                    pageSize: 20,
                    totalItems: 2,
                    totalPages: 1,
                    hasNextPage: false,
                    hasPrevPage: false,
                },
            });

            const result = await queueService.listQueues({}, { page: 1, pageSize: 20 });

            expect(result.data).toHaveLength(2);
            expect(result.pagination.totalItems).toBe(2);
            expect(result.pagination.page).toBe(1);
        });

        it('should filter by isActive', async () => {
            mockQueueRepository.findWithFilters.mockResolvedValue({
                data: [mockQueue],
                pagination: {
                    page: 1,
                    pageSize: 20,
                    totalItems: 1,
                    totalPages: 1,
                    hasNextPage: false,
                    hasPrevPage: false,
                },
            });

            const result = await queueService.listQueues(
                { isActive: true },
                { page: 1, pageSize: 20 }
            );

            expect(result.data).toHaveLength(1);
        });
    });

    describe('activateQueue', () => {
        it('should activate queue successfully', async () => {
            mockQueueRepository.findById.mockResolvedValue({
                ...mockQueue,
                isActive: false,
            });
            mockQueueRepository.update.mockResolvedValue(undefined);

            await expect(
                queueService.activateQueue('queue-123', 'admin-123')
            ).resolves.toBeUndefined();

            expect(mockQueueRepository.update).toHaveBeenCalledWith('queue-123', {
                isActive: true,
            });
        });

        it('should throw error if queue not found', async () => {
            mockQueueRepository.findById.mockResolvedValue(null);

            await expect(queueService.activateQueue('nonexistent', 'admin-123')).rejects.toThrow(
                NotFound
            );
        });
    });

    describe('deactivateQueue', () => {
        it('should deactivate queue successfully', async () => {
            mockQueueRepository.findById.mockResolvedValue(mockQueue);
            mockQueueMemberRepository.findMembersByQueue.mockResolvedValue([]);
            mockQueueRepository.update.mockResolvedValue(undefined);

            await expect(
                queueService.deactivateQueue('queue-123', 'admin-123')
            ).resolves.toBeUndefined();

            expect(mockQueueRepository.update).toHaveBeenCalledWith('queue-123', {
                isActive: false,
            });
        });

        it('should throw error for GRO queue', async () => {
            mockQueueRepository.findById.mockResolvedValue(mockGroQueue);

            await expect(queueService.deactivateQueue('queue-gro', 'admin-123')).rejects.toThrow(
                BusinessError
            );
        });

        it('should throw error if queue has members', async () => {
            mockQueueRepository.findById.mockResolvedValue(mockQueue);
            mockQueueMemberRepository.findMembersByQueue.mockResolvedValue([mockMember]);

            await expect(queueService.deactivateQueue('queue-123', 'admin-123')).rejects.toThrow(
                BusinessError
            );
        });
    });

    describe('deleteQueue', () => {
        it('should delete queue successfully', async () => {
            mockQueueRepository.findById.mockResolvedValue(mockQueue);
            mockCaseRepository.countByQueue.mockResolvedValue(0);
            mockQueueRepository.delete.mockResolvedValue(true);

            await expect(
                queueService.deleteQueue('queue-123', 'admin-123')
            ).resolves.toBeUndefined();

            expect(mockQueueRepository.delete).toHaveBeenCalledWith('queue-123');
        });

        it('should throw error for GRO queue', async () => {
            mockQueueRepository.findById.mockResolvedValue(mockGroQueue);

            await expect(queueService.deleteQueue('queue-gro', 'admin-123')).rejects.toThrow(
                BusinessError
            );
        });

        it('should throw error if queue has active cases', async () => {
            mockQueueRepository.findById.mockResolvedValue(mockQueue);
            mockCaseRepository.countByQueue.mockResolvedValue(5);

            await expect(queueService.deleteQueue('queue-123', 'admin-123')).rejects.toThrow(
                BusinessError
            );
        });
    });

    describe('getQueueMembers', () => {
        it('should return queue members', async () => {
            mockQueueRepository.findById.mockResolvedValue(mockQueue);
            mockQueueMemberRepository.findMembersByQueue.mockResolvedValue([mockMember]);

            const result = await queueService.getQueueMembers('queue-123');

            expect(result).toHaveLength(1);
            expect(result[0].email).toBe('agent@example.com');
        });

        it('should throw error if queue not found', async () => {
            mockQueueRepository.findById.mockResolvedValue(null);

            await expect(queueService.getQueueMembers('nonexistent')).rejects.toThrow(NotFound);
        });
    });

    describe('getQueueStats', () => {
        it('should return queue statistics', async () => {
            mockQueueRepository.findById.mockResolvedValue(mockQueue);
            mockCaseRepository.countByQueue.mockResolvedValue(10);
            mockCaseRepository.countByQueueSince.mockResolvedValue(5);

            const result = await queueService.getQueueStats('queue-123');

            expect(result.queueId).toBe('queue-123');
            expect(typeof result.openCases).toBe('number');
            expect(typeof result.pendingCases).toBe('number');
            expect(typeof result.casesToday).toBe('number');
        });

        it('should throw error if queue not found', async () => {
            mockQueueRepository.findById.mockResolvedValue(null);

            await expect(queueService.getQueueStats('nonexistent')).rejects.toThrow(NotFound);
        });
    });

    describe('setDefaultQueue', () => {
        it('should set default queue successfully (new setting)', async () => {
            mockQueueRepository.findById.mockResolvedValue(mockQueue);
            mockSystemSettingRepository.findByKey.mockResolvedValue(null);
            mockSystemSettingRepository.create.mockResolvedValue({});

            await expect(
                queueService.setDefaultQueue('queue-123', 'admin-123')
            ).resolves.toBeUndefined();

            expect(mockSystemSettingRepository.create).toHaveBeenCalled();
        });

        it('should update existing default queue setting', async () => {
            mockQueueRepository.findById.mockResolvedValue(mockQueue);
            mockSystemSettingRepository.findByKey.mockResolvedValue({
                id: 'setting-123',
                value: 'old-queue-id',
            });
            mockSystemSettingRepository.update.mockResolvedValue(undefined);

            await expect(
                queueService.setDefaultQueue('queue-123', 'admin-123')
            ).resolves.toBeUndefined();

            expect(mockSystemSettingRepository.update).toHaveBeenCalledWith(
                'setting-123',
                { value: 'queue-123' },
                undefined
            );
        });

        it('should throw error if queue not found', async () => {
            mockQueueRepository.findById.mockResolvedValue(null);

            await expect(queueService.setDefaultQueue('nonexistent', 'admin-123')).rejects.toThrow(
                NotFound
            );
        });
    });

    describe('getDefaultQueue', () => {
        it('should return default queue when set', async () => {
            mockSystemSettingRepository.findByKey.mockResolvedValue({
                value: 'queue-123',
            });
            mockQueueRepository.findById.mockResolvedValue(mockQueue);
            mockQueueMemberRepository.count.mockResolvedValue(5);

            const result = await queueService.getDefaultQueue();

            expect(result).not.toBeNull();
            expect(result?.id).toBe('queue-123');
            expect(result?.isDefault).toBe(true);
        });

        it('should return null when no default set', async () => {
            mockSystemSettingRepository.findByKey.mockResolvedValue(null);

            const result = await queueService.getDefaultQueue();

            expect(result).toBeNull();
        });
    });
});
