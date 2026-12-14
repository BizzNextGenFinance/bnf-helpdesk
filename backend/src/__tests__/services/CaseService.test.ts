/* eslint-disable @typescript-eslint/no-explicit-any */
import {
    CaseStatus,
    CasePriority,
    ChannelType,
    UserRole,
    UserStatus,
    AssignmentType,
} from '../../app/models/enums';

jest.mock('../../app/models', () => ({
    Case: jest.fn(),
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
        WITHDRAW_REQUESTED: 'WITHDRAW_REQUESTED',
        WITHDRAWN: 'WITHDRAWN',
    },
    CasePriority: {
        CRITICAL: 'CRITICAL',
        HIGH: 'HIGH',
        MEDIUM: 'MEDIUM',
        LOW: 'LOW',
    },
    ChannelType: {
        WHATSAPP: 'WHATSAPP',
        WEB_CHAT: 'WEB_CHAT',
        EMPLOYEE_PORTAL: 'EMPLOYEE_PORTAL',
    },
    UserRole: {
        ADMIN: 'ADMIN',
        GRO: 'GRO',
        AGENT: 'AGENT',
    },
    UserStatus: {
        ACTIVE: 'ACTIVE',
        INACTIVE: 'INACTIVE',
        SUSPENDED: 'SUSPENDED',
    },
    AssignmentType: {
        QUEUE_ASSIGNMENT: 'QUEUE_ASSIGNMENT',
        USER_ASSIGNMENT: 'USER_ASSIGNMENT',
        REASSIGNMENT: 'REASSIGNMENT',
        AUTO_ASSIGNMENT: 'AUTO_ASSIGNMENT',
        ESCALATION_TRANSFER: 'ESCALATION_TRANSFER',
        DE_ESCALATION_TRANSFER: 'DE_ESCALATION_TRANSFER',
    },
    EscalationType: {
        ESCALATION: 'ESCALATION',
        DE_ESCALATION: 'DE_ESCALATION',
    },
    EscalationTrigger: {
        MANUAL: 'MANUAL',
        SLA_BREACH: 'SLA_BREACH',
        SENSITIVE_CASE: 'SENSITIVE_CASE',
        REPEATED_REOPEN: 'REPEATED_REOPEN',
    },
    Category: jest.fn(),
    Queue: jest.fn(),
    User: jest.fn(),
    CaseNote: jest.fn(),
}));

const mockCaseRepository = {
    findById: jest.fn(),
    findByCaseNumber: jest.fn(),
    findWithDetails: jest.fn(),
    findWithFilters: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    generateCaseNumber: jest.fn(),
    countByAssignedUser: jest.fn(),
};

const mockCategoryRepository = {
    findById: jest.fn(),
};

const mockQueueRepository = {
    findById: jest.fn(),
    findGroQueue: jest.fn(),
};

const mockQueueMemberRepository = {
    isMember: jest.fn(),
    findMembersByQueue: jest.fn(),
};

const mockCaseStatusHistoryRepository = {
    createEntry: jest.fn(),
    findByCase: jest.fn(),
};

const mockCaseAssignmentHistoryRepository = {
    createEntry: jest.fn(),
    findByCase: jest.fn(),
};

const mockEscalationHistoryRepository = {
    createEntry: jest.fn(),
    findByCase: jest.fn(),
};

const mockCaseNoteRepository = {
    createNote: jest.fn(),
    findByCase: jest.fn(),
};

const mockUserRepository = {
    findById: jest.fn(),
};

const mockCategoryMemberRepository = {
    isMember: jest.fn(),
    findAgentsForCategoryOrParent: jest.fn(),
};

const mockConversationRepository = {
    findByCaseIds: jest.fn(),
};

const mockMessageRepository = {
    countUnreadByConversations: jest.fn(),
};

jest.mock('../../app/repositories', () => ({
    caseRepository: mockCaseRepository,
    categoryRepository: mockCategoryRepository,
    queueRepository: mockQueueRepository,
    queueMemberRepository: mockQueueMemberRepository,
    caseStatusHistoryRepository: mockCaseStatusHistoryRepository,
    caseAssignmentHistoryRepository: mockCaseAssignmentHistoryRepository,
    escalationHistoryRepository: mockEscalationHistoryRepository,
    caseNoteRepository: mockCaseNoteRepository,
    userRepository: mockUserRepository,
    categoryMemberRepository: mockCategoryMemberRepository,
    conversationRepository: mockConversationRepository,
    messageRepository: mockMessageRepository,
}));

const mockTransaction = {
    commit: jest.fn(),
    rollback: jest.fn(),
};

jest.mock('../../app/connections/database', () => ({
    sequelize: {
        transaction: jest.fn(() => Promise.resolve(mockTransaction)),
    },
}));

import { caseService } from '../../app/services/CaseService';
import { NotFound, BusinessError, Forbidden } from '../../app/common/error';

const mockCategory = {
    id: 'cat-123',
    code: 'GEN',
    name: 'General',
    isActive: true,
    isSensitive: false,
    defaultQueueId: 'queue-123',
};

const mockQueue = {
    id: 'queue-123',
    code: 'GEN-Q',
    name: 'General Queue',
    isActive: true,
    isGroQueue: false,
};

const mockAgent = {
    id: 'agent-123',
    firstName: 'John',
    lastName: 'Doe',
    role: UserRole.AGENT,
    status: UserStatus.ACTIVE,
};

const mockCase = {
    id: 'case-123',
    caseNumber: 'BNF-2024-00001',
    customerId: 'cust-123',
    customerName: 'Test Customer',
    customerMobile: '9876543210',
    customerEmail: 'test@example.com',
    loanAccountNumber: 'LOAN-001',
    categoryId: 'cat-123',
    priority: CasePriority.MEDIUM,
    channel: ChannelType.WEB_CHAT,
    status: CaseStatus.NEW,
    assignedQueueId: 'queue-123',
    assignedTo: null,
    assignedAt: null,
    pickedAt: null,
    isEscalated: false,
    isSensitive: false,
    escalationCount: 0,
    escalatedAt: null,
    escalatedBy: null,
    escalationReason: null,
    resolutionSummary: null,
    resolutionAction: null,
    resolvedAt: null,
    resolvedBy: null,
    closedAt: null,
    closedBy: null,
    closureReason: null,
    reopenCount: 0,
    lastReopenedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
};

describe('CaseService', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockTransaction.commit.mockClear();
        mockTransaction.rollback.mockClear();
    });

    describe('createCase', () => {
        it('should create case successfully with auto case number', async () => {
            mockCategoryRepository.findById.mockResolvedValue(mockCategory);
            mockQueueRepository.findById.mockResolvedValue(mockQueue);
            mockCaseRepository.generateCaseNumber.mockResolvedValue('BNF-2024-00001');
            mockCaseRepository.create.mockResolvedValue(mockCase);
            mockCaseStatusHistoryRepository.createEntry.mockResolvedValue({});
            mockCaseAssignmentHistoryRepository.createEntry.mockResolvedValue({});
            mockCaseRepository.findWithDetails.mockResolvedValue(mockCase);

            const result = await caseService.createCase({
                customerId: 'cust-123',
                customerName: 'Test Customer',
                customerMobile: '9876543210',
                categoryId: 'cat-123',
                channel: ChannelType.WEB_CHAT,
            });

            expect(result.caseNumber).toBe('BNF-2024-00001');
            expect(mockCaseRepository.generateCaseNumber).toHaveBeenCalled();
            expect(mockCaseRepository.create).toHaveBeenCalled();
            expect(mockTransaction.commit).toHaveBeenCalled();
        });

        it('should auto-assign to queue based on category', async () => {
            mockCategoryRepository.findById.mockResolvedValue(mockCategory);
            mockQueueRepository.findById.mockResolvedValue(mockQueue);
            mockCaseRepository.generateCaseNumber.mockResolvedValue('BNF-2024-00001');
            mockCaseRepository.create.mockResolvedValue(mockCase);
            mockCaseStatusHistoryRepository.createEntry.mockResolvedValue({});
            mockCaseAssignmentHistoryRepository.createEntry.mockResolvedValue({});
            mockCaseRepository.findWithDetails.mockResolvedValue(mockCase);

            await caseService.createCase({
                customerId: 'cust-123',
                customerName: 'Test Customer',
                customerMobile: '9876543210',
                categoryId: 'cat-123',
                channel: ChannelType.WEB_CHAT,
            });

            expect(mockCaseAssignmentHistoryRepository.createEntry).toHaveBeenCalledWith(
                expect.any(String),
                AssignmentType.QUEUE_ASSIGNMENT,
                expect.objectContaining({ toQueueId: 'queue-123' })
            );
        });

        it('should throw error for invalid category', async () => {
            mockCategoryRepository.findById.mockResolvedValue(null);

            await expect(
                caseService.createCase({
                    customerId: 'cust-123',
                    customerName: 'Test Customer',
                    customerMobile: '9876543210',
                    categoryId: 'invalid-cat',
                    channel: ChannelType.WEB_CHAT,
                })
            ).rejects.toThrow(NotFound);
        });

        it('should throw error for inactive category', async () => {
            mockCategoryRepository.findById.mockResolvedValue({ ...mockCategory, isActive: false });

            await expect(
                caseService.createCase({
                    customerId: 'cust-123',
                    customerName: 'Test Customer',
                    customerMobile: '9876543210',
                    categoryId: 'cat-123',
                    channel: ChannelType.WEB_CHAT,
                })
            ).rejects.toThrow(BusinessError);
        });
    });

    describe('getCaseById', () => {
        it('should return case successfully', async () => {
            mockCaseRepository.findWithDetails.mockResolvedValue(mockCase);

            const result = await caseService.getCaseById('case-123');

            expect(result.id).toBe('case-123');
            expect(result.caseNumber).toBe('BNF-2024-00001');
        });

        it('should throw NotFound for non-existent case', async () => {
            mockCaseRepository.findWithDetails.mockResolvedValue(null);

            await expect(caseService.getCaseById('non-existent')).rejects.toThrow(NotFound);
        });
    });

    describe('acknowledgeCase', () => {
        it('should acknowledge case successfully', async () => {
            const newCase = { ...mockCase, status: CaseStatus.NEW };
            mockCaseRepository.findById.mockResolvedValue(newCase);
            mockCaseRepository.update.mockResolvedValue(undefined);
            mockCaseStatusHistoryRepository.createEntry.mockResolvedValue({});
            mockCaseRepository.findWithDetails.mockResolvedValue({
                ...newCase,
                status: CaseStatus.ACKNOWLEDGED,
            });

            const result = await caseService.acknowledgeCase('case-123', 'agent-123');

            expect(result.status).toBe(CaseStatus.ACKNOWLEDGED);
            expect(mockTransaction.commit).toHaveBeenCalled();
        });

        it('should throw error for invalid transition', async () => {
            const resolvedCase = { ...mockCase, status: CaseStatus.RESOLVED };
            mockCaseRepository.findById.mockResolvedValue(resolvedCase);

            await expect(caseService.acknowledgeCase('case-123', 'agent-123')).rejects.toThrow(
                BusinessError
            );
        });
    });

    describe('assignCase', () => {
        it('should assign case successfully', async () => {
            const acknowledgedCase = {
                ...mockCase,
                status: CaseStatus.ACKNOWLEDGED,
                assignedQueueId: 'queue-123',
            };
            mockCaseRepository.findById.mockResolvedValue(acknowledgedCase);
            mockUserRepository.findById.mockResolvedValue(mockAgent);
            mockCategoryRepository.findById.mockResolvedValue(mockCategory);
            mockCategoryMemberRepository.isMember.mockResolvedValue(true);
            mockCaseRepository.update.mockResolvedValue(undefined);
            mockCaseStatusHistoryRepository.createEntry.mockResolvedValue({});
            mockCaseAssignmentHistoryRepository.createEntry.mockResolvedValue({});
            mockCaseRepository.findWithDetails.mockResolvedValue({
                ...acknowledgedCase,
                status: CaseStatus.ASSIGNED,
                assignedTo: 'agent-123',
            });

            const result = await caseService.assignCase('case-123', 'agent-123', 'admin-123');

            expect(result.status).toBe(CaseStatus.ASSIGNED);
            expect(mockTransaction.commit).toHaveBeenCalled();
        });

        it('should throw error when agent not in category', async () => {
            const caseData = {
                ...mockCase,
                status: CaseStatus.ACKNOWLEDGED,
                assignedQueueId: 'queue-123',
            };
            mockCaseRepository.findById.mockResolvedValue(caseData);
            mockUserRepository.findById.mockResolvedValue(mockAgent);
            mockCategoryRepository.findById.mockResolvedValue(mockCategory);
            mockCategoryMemberRepository.isMember.mockResolvedValue(false);

            await expect(
                caseService.assignCase('case-123', 'agent-123', 'admin-123')
            ).rejects.toThrow(BusinessError);
        });

        it('should throw error when category not assigned to case', async () => {
            const caseData = {
                ...mockCase,
                status: CaseStatus.ACKNOWLEDGED,
                categoryId: null,
            };
            mockCaseRepository.findById.mockResolvedValue(caseData);
            mockUserRepository.findById.mockResolvedValue(mockAgent);

            await expect(
                caseService.assignCase('case-123', 'agent-123', 'admin-123')
            ).rejects.toThrow(BusinessError);
        });
    });

    describe('startProgress', () => {
        it('should start progress successfully', async () => {
            const assignedCase = {
                ...mockCase,
                status: CaseStatus.ASSIGNED,
                assignedTo: 'agent-123',
            };
            mockCaseRepository.findById.mockResolvedValue(assignedCase);
            mockCaseRepository.update.mockResolvedValue(undefined);
            mockCaseStatusHistoryRepository.createEntry.mockResolvedValue({});
            mockCaseRepository.findWithDetails.mockResolvedValue({
                ...assignedCase,
                status: CaseStatus.IN_PROGRESS,
            });

            const result = await caseService.startProgress('case-123', 'agent-123');

            expect(result.status).toBe(CaseStatus.IN_PROGRESS);
        });

        it('should throw error when case not assigned to agent', async () => {
            const assignedCase = {
                ...mockCase,
                status: CaseStatus.ASSIGNED,
                assignedTo: 'other-agent',
            };
            mockCaseRepository.findById.mockResolvedValue(assignedCase);

            await expect(caseService.startProgress('case-123', 'agent-123')).rejects.toThrow(
                Forbidden
            );
        });
    });

    describe('resolveCase', () => {
        it('should resolve case successfully', async () => {
            const inProgressCase = {
                ...mockCase,
                status: CaseStatus.IN_PROGRESS,
                assignedTo: 'agent-123',
            };
            mockCaseRepository.findById.mockResolvedValue(inProgressCase);
            mockCaseRepository.update.mockResolvedValue(undefined);
            mockCaseStatusHistoryRepository.createEntry.mockResolvedValue({});
            mockCaseRepository.findWithDetails.mockResolvedValue({
                ...inProgressCase,
                status: CaseStatus.RESOLVED,
                resolutionSummary: 'Issue fixed',
            });

            const result = await caseService.resolveCase(
                'case-123',
                { resolutionSummary: 'Issue fixed' },
                'agent-123'
            );

            expect(result.status).toBe(CaseStatus.RESOLVED);
            expect(mockTransaction.commit).toHaveBeenCalled();
        });

        it('should throw error when resolution not provided', async () => {
            await expect(
                caseService.resolveCase('case-123', { resolutionSummary: '' }, 'agent-123')
            ).rejects.toThrow(BusinessError);
        });

        it('should throw error for invalid transition', async () => {
            const newCase = { ...mockCase, status: CaseStatus.NEW };
            mockCaseRepository.findById.mockResolvedValue(newCase);

            await expect(
                caseService.resolveCase('case-123', { resolutionSummary: 'Fixed' }, 'agent-123')
            ).rejects.toThrow(BusinessError);
        });
    });

    describe('closeCase', () => {
        it('should close case successfully', async () => {
            const resolvedCase = { ...mockCase, status: CaseStatus.RESOLVED };
            mockCaseRepository.findById.mockResolvedValue(resolvedCase);
            mockCaseRepository.update.mockResolvedValue(undefined);
            mockCaseStatusHistoryRepository.createEntry.mockResolvedValue({});
            mockCaseRepository.findWithDetails.mockResolvedValue({
                ...resolvedCase,
                status: CaseStatus.CLOSED,
            });

            const result = await caseService.closeCase('case-123', 'admin-123');

            expect(result.status).toBe(CaseStatus.CLOSED);
        });

        it('should throw error when case not resolved', async () => {
            const inProgressCase = { ...mockCase, status: CaseStatus.IN_PROGRESS };
            mockCaseRepository.findById.mockResolvedValue(inProgressCase);

            await expect(caseService.closeCase('case-123', 'admin-123')).rejects.toThrow(
                BusinessError
            );
        });
    });

    describe('reopenCase', () => {
        it('should reopen case successfully', async () => {
            const closedCase = { ...mockCase, status: CaseStatus.CLOSED, reopenCount: 0 };
            mockCaseRepository.findById.mockResolvedValue(closedCase);
            mockCaseRepository.update.mockResolvedValue(undefined);
            mockCaseStatusHistoryRepository.createEntry.mockResolvedValue({});
            mockCaseRepository.findWithDetails.mockResolvedValue({
                ...closedCase,
                status: CaseStatus.REOPENED,
                reopenCount: 1,
            });

            const result = await caseService.reopenCase(
                'case-123',
                'Customer not satisfied',
                'admin-123'
            );

            expect(result.status).toBe(CaseStatus.REOPENED);
            expect(result.reopenCount).toBe(1);
        });

        it('should throw error when reason not provided', async () => {
            await expect(caseService.reopenCase('case-123', '', 'admin-123')).rejects.toThrow(
                BusinessError
            );
        });
    });

    describe('escalateCase', () => {
        it('should escalate to GRO successfully', async () => {
            const inProgressCase = {
                ...mockCase,
                status: CaseStatus.IN_PROGRESS,
                assignedTo: 'agent-123',
                assignedQueueId: 'queue-123',
            };
            const groUser = { ...mockAgent, id: 'gro-123', role: UserRole.GRO };

            mockCaseRepository.findById.mockResolvedValue(inProgressCase);
            mockQueueMemberRepository.findMembersByQueue.mockResolvedValue([groUser]);
            mockCaseRepository.update.mockResolvedValue(undefined);
            mockCaseStatusHistoryRepository.createEntry.mockResolvedValue({});
            mockEscalationHistoryRepository.createEntry.mockResolvedValue({});
            mockCaseRepository.findWithDetails.mockResolvedValue({
                ...inProgressCase,
                status: CaseStatus.ESCALATED,
                isEscalated: true,
            });

            const result = await caseService.escalateCase(
                'case-123',
                { reason: 'Need GRO review', escalateTo: 'GRO' },
                'agent-123'
            );

            expect(result.status).toBe(CaseStatus.ESCALATED);
            expect(result.isEscalated).toBe(true);
        });

        it('should escalate to GRO successfully', async () => {
            const inProgressCase = {
                ...mockCase,
                status: CaseStatus.IN_PROGRESS,
                assignedTo: 'agent-123',
            };
            const groQueue = { ...mockQueue, id: 'gro-queue', isGroQueue: true };
            const gro = { ...mockAgent, id: 'gro-123', role: UserRole.GRO };

            mockCaseRepository.findById.mockResolvedValue(inProgressCase);
            mockQueueRepository.findGroQueue.mockResolvedValue(groQueue);
            mockQueueMemberRepository.findMembersByQueue.mockResolvedValue([gro]);
            mockCaseRepository.update.mockResolvedValue(undefined);
            mockCaseStatusHistoryRepository.createEntry.mockResolvedValue({});
            mockEscalationHistoryRepository.createEntry.mockResolvedValue({});
            mockCaseAssignmentHistoryRepository.createEntry.mockResolvedValue({});
            mockCaseRepository.findWithDetails.mockResolvedValue({
                ...inProgressCase,
                status: CaseStatus.ESCALATED,
                isEscalated: true,
                assignedQueueId: 'gro-queue',
            });

            const result = await caseService.escalateCase(
                'case-123',
                { reason: 'Regulatory escalation', escalateTo: 'GRO' },
                'agent-123'
            );

            expect(result.status).toBe(CaseStatus.ESCALATED);
        });

        it('should throw error when reason not provided', async () => {
            await expect(
                caseService.escalateCase('case-123', { reason: '' }, 'agent-123')
            ).rejects.toThrow(BusinessError);
        });
    });

    describe('addNote', () => {
        it('should add internal note successfully', async () => {
            const note = {
                id: 'note-123',
                caseId: 'case-123',
                content: 'Internal note',
                isInternal: true,
                createdBy: 'agent-123',
                createdAt: new Date(),
            };
            mockCaseRepository.findById.mockResolvedValue(mockCase);
            mockCaseNoteRepository.createNote.mockResolvedValue(note);
            mockUserRepository.findById.mockResolvedValue(mockAgent);

            const result = await caseService.addNote(
                'case-123',
                { content: 'Internal note', isInternal: true },
                'agent-123'
            );

            expect(result.content).toBe('Internal note');
            expect(result.isInternal).toBe(true);
        });

        it('should add external note successfully', async () => {
            const note = {
                id: 'note-123',
                caseId: 'case-123',
                content: 'External note',
                isInternal: false,
                createdBy: 'agent-123',
                createdAt: new Date(),
            };
            mockCaseRepository.findById.mockResolvedValue(mockCase);
            mockCaseNoteRepository.createNote.mockResolvedValue(note);
            mockUserRepository.findById.mockResolvedValue(mockAgent);

            const result = await caseService.addNote(
                'case-123',
                { content: 'External note', isInternal: false },
                'agent-123'
            );

            expect(result.isInternal).toBe(false);
        });
    });

    describe('getHistory', () => {
        it('should return all history entries', async () => {
            mockCaseRepository.findById.mockResolvedValue(mockCase);
            mockCaseStatusHistoryRepository.findByCase.mockResolvedValue([
                {
                    id: 'sh-1',
                    fromStatus: null,
                    toStatus: CaseStatus.NEW,
                    isSystem: true,
                    createdAt: new Date(),
                },
            ]);
            mockCaseAssignmentHistoryRepository.findByCase.mockResolvedValue([]);
            mockEscalationHistoryRepository.findByCase.mockResolvedValue([]);

            const result = await caseService.getHistory('case-123');

            expect(result.length).toBe(1);
            expect(result[0].type).toBe('STATUS_CHANGE');
        });
    });

    describe('listCases', () => {
        it('should list cases with filters', async () => {
            const paginatedResult = {
                data: [mockCase],
                pagination: {
                    page: 1,
                    pageSize: 20,
                    totalItems: 1,
                    totalPages: 1,
                    hasNextPage: false,
                    hasPrevPage: false,
                },
            };
            mockCaseRepository.findWithFilters.mockResolvedValue(paginatedResult);
            mockConversationRepository.findByCaseIds.mockResolvedValue(
                new Map([['case-123', 'conv-123']])
            );
            mockMessageRepository.countUnreadByConversations.mockResolvedValue(
                new Map([['conv-123', 0]])
            );

            const result = await caseService.listCases(
                { status: CaseStatus.NEW },
                { page: 1, pageSize: 20 }
            );

            expect(result.data.length).toBe(1);
            expect(result.pagination.totalItems).toBe(1);
        });
    });

    describe('withdrawCase', () => {
        it('should withdraw case successfully', async () => {
            const newCase = { ...mockCase, status: CaseStatus.NEW };
            mockCaseRepository.findById.mockResolvedValue(newCase);
            mockCaseRepository.update.mockResolvedValue(undefined);
            mockCaseStatusHistoryRepository.createEntry.mockResolvedValue({});
            mockCaseRepository.findWithDetails.mockResolvedValue({
                ...newCase,
                status: CaseStatus.WITHDRAWN,
            });

            const result = await caseService.withdrawCase('case-123', 'Customer cancelled');

            expect(result.status).toBe(CaseStatus.WITHDRAWN);
        });

        it('should throw error when reason not provided', async () => {
            await expect(caseService.withdrawCase('case-123', '')).rejects.toThrow(BusinessError);
        });
    });

    describe('autoAssignCase', () => {
        it('should auto-assign using round-robin', async () => {
            const unassignedCase = {
                ...mockCase,
                status: CaseStatus.NEW,
                assignedQueueId: 'queue-123',
                assignedTo: null,
            };
            const categoryMembers = [
                { ...mockAgent, id: 'agent-1', status: UserStatus.ACTIVE, role: UserRole.AGENT },
                { ...mockAgent, id: 'agent-2', status: UserStatus.ACTIVE, role: UserRole.AGENT },
            ];

            mockCaseRepository.findById.mockResolvedValue(unassignedCase);
            mockCategoryMemberRepository.findAgentsForCategoryOrParent.mockResolvedValue(
                categoryMembers
            );
            mockCaseRepository.countByAssignedUser.mockImplementation((agentId: string) =>
                agentId === 'agent-1' ? Promise.resolve(5) : Promise.resolve(2)
            );
            mockCategoryRepository.findById.mockResolvedValue(mockCategory);
            mockCategoryMemberRepository.isMember.mockResolvedValue(true);
            mockCaseRepository.update.mockResolvedValue(undefined);
            mockCaseStatusHistoryRepository.createEntry.mockResolvedValue({});
            mockCaseAssignmentHistoryRepository.createEntry.mockResolvedValue({});
            mockCaseRepository.findWithDetails.mockResolvedValue({
                ...unassignedCase,
                status: CaseStatus.ASSIGNED,
                assignedTo: 'agent-2',
                assignee: { id: 'agent-2', firstName: 'John', lastName: 'Doe' },
            });

            const result = await caseService.autoAssignCase('case-123');

            expect(result.assignedAgent?.id).toBe('agent-2');
        });

        it('should throw error when no agents available', async () => {
            const unassignedCase = {
                ...mockCase,
                status: CaseStatus.NEW,
                assignedQueueId: 'queue-123',
            };

            mockCaseRepository.findById.mockResolvedValue(unassignedCase);
            mockCategoryMemberRepository.findAgentsForCategoryOrParent.mockResolvedValue([]);

            await expect(caseService.autoAssignCase('case-123')).rejects.toThrow(BusinessError);
        });
    });
});
