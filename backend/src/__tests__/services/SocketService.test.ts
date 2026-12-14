/* eslint-disable @typescript-eslint/no-explicit-any */

jest.mock('../../app/models', () => ({
    UserRole: {
        ADMIN: 'ADMIN',
        GRO: 'GRO',
        AGENT: 'AGENT',
    },
    CaseStatus: {
        NEW: 'NEW',
        ASSIGNED: 'ASSIGNED',
        IN_PROGRESS: 'IN_PROGRESS',
        ESCALATED: 'ESCALATED',
    },
    CasePriority: {
        HIGH: 'HIGH',
        MEDIUM: 'MEDIUM',
        LOW: 'LOW',
    },
    ChannelType: {
        WEB_CHAT: 'WEB_CHAT',
        WHATSAPP: 'WHATSAPP',
    },
}));

import { Server as SocketServer, Socket } from 'socket.io';
import { UserRole, CaseStatus, CasePriority, ChannelType } from '../../app/models';
import { AgentStatus, ROOM_PREFIX } from '../../app/websocket/types';
import { socketService } from '../../app/services/SocketService';

const mockEmit = jest.fn();
const mockTo = jest.fn().mockReturnValue({ emit: mockEmit });
const mockJoin = jest.fn();
const mockLeave = jest.fn();
const mockRooms = new Map();

const mockIO = {
    to: mockTo,
    emit: mockEmit,
    sockets: {
        adapter: {
            rooms: mockRooms,
        },
    },
} as unknown as SocketServer;

describe('SocketService', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        (socketService as any).io = null;
        (socketService as any).userSocketMap = new Map();
    });

    describe('initialize', () => {
        it('should initialize with socket.io instance', () => {
            socketService.initialize(mockIO as any);
            expect(socketService.isInitialized()).toBe(true);
            expect(socketService.getIO()).toBe(mockIO);
        });
    });

    describe('isInitialized', () => {
        it('should return false when not initialized', () => {
            expect(socketService.isInitialized()).toBe(false);
        });

        it('should return true when initialized', () => {
            socketService.initialize(mockIO as any);
            expect(socketService.isInitialized()).toBe(true);
        });
    });

    describe('user socket management', () => {
        it('should register user socket', () => {
            socketService.registerUserSocket('user-1', 'socket-1');
            expect(socketService.getUserSocketIds('user-1')).toEqual(['socket-1']);
        });

        it('should allow multiple sockets per user', () => {
            socketService.registerUserSocket('user-1', 'socket-1');
            socketService.registerUserSocket('user-1', 'socket-2');
            expect(socketService.getUserSocketIds('user-1')).toHaveLength(2);
            expect(socketService.getUserSocketIds('user-1')).toContain('socket-1');
            expect(socketService.getUserSocketIds('user-1')).toContain('socket-2');
        });

        it('should unregister user socket', () => {
            socketService.registerUserSocket('user-1', 'socket-1');
            socketService.registerUserSocket('user-1', 'socket-2');
            socketService.unregisterUserSocket('user-1', 'socket-1');
            expect(socketService.getUserSocketIds('user-1')).toEqual(['socket-2']);
        });

        it('should remove user when last socket is unregistered', () => {
            socketService.registerUserSocket('user-1', 'socket-1');
            socketService.unregisterUserSocket('user-1', 'socket-1');
            expect(socketService.getUserSocketIds('user-1')).toEqual([]);
        });

        it('should return true when user is online', () => {
            socketService.registerUserSocket('user-1', 'socket-1');
            expect(socketService.isUserOnline('user-1')).toBe(true);
        });

        it('should return false when user is offline', () => {
            expect(socketService.isUserOnline('user-1')).toBe(false);
        });
    });

    describe('room management', () => {
        it('should join room', () => {
            const mockSocket = {
                join: mockJoin,
                data: { joinedRooms: new Set() },
            } as unknown as Socket;

            socketService.joinRoom(mockSocket, 'test-room');
            expect(mockJoin).toHaveBeenCalledWith('test-room');
            expect(mockSocket.data.joinedRooms.has('test-room')).toBe(true);
        });

        it('should leave room', () => {
            const joinedRooms = new Set(['test-room']);
            const mockSocket = {
                leave: mockLeave,
                data: { joinedRooms },
            } as unknown as Socket;

            socketService.leaveRoom(mockSocket, 'test-room');
            expect(mockLeave).toHaveBeenCalledWith('test-room');
            expect(mockSocket.data.joinedRooms.has('test-room')).toBe(false);
        });
    });

    describe('emit methods', () => {
        beforeEach(() => {
            socketService.initialize(mockIO as any);
        });

        it('should emit to user room', () => {
            socketService.emitToUser('user-123', 'case:created', { caseId: 'case-1' } as any);
            expect(mockTo).toHaveBeenCalledWith(`${ROOM_PREFIX.USER}user-123`);
            expect(mockEmit).toHaveBeenCalledWith('case:created', { caseId: 'case-1' });
        });

        it('should emit to case room', () => {
            socketService.emitToCase('case-123', 'case:updated', { caseId: 'case-123' } as any);
            expect(mockTo).toHaveBeenCalledWith(`${ROOM_PREFIX.CASE}case-123`);
            expect(mockEmit).toHaveBeenCalledWith('case:updated', { caseId: 'case-123' });
        });

        it('should emit to queue room', () => {
            socketService.emitToQueue('queue-123', 'queue:case-added', {
                queueId: 'queue-123',
            } as any);
            expect(mockTo).toHaveBeenCalledWith(`${ROOM_PREFIX.QUEUE}queue-123`);
            expect(mockEmit).toHaveBeenCalledWith('queue:case-added', { queueId: 'queue-123' });
        });

        it('should emit to role room', () => {
            socketService.emitToRole(UserRole.GRO, 'case:created', {
                caseId: 'case-1',
            } as any);
            expect(mockTo).toHaveBeenCalledWith(`${ROOM_PREFIX.ROLE}${UserRole.GRO}`);
            expect(mockEmit).toHaveBeenCalledWith('case:created', { caseId: 'case-1' });
        });

        it('should not emit when not initialized', () => {
            (socketService as any).io = null;
            socketService.emitToUser('user-123', 'case:created', { caseId: 'case-1' } as any);
            expect(mockTo).not.toHaveBeenCalled();
        });
    });

    describe('notifyCaseCreated', () => {
        beforeEach(() => {
            socketService.initialize(mockIO as any);
        });

        it('should emit to queue, GRO, and admin roles', () => {
            const caseData = {
                caseId: 'case-123',
                caseNumber: 'BNF-00001',
                customerId: 'cust-1',
                customerName: 'John Doe',
                customerMobile: '9876543210',
                status: CaseStatus.NEW,
                priority: CasePriority.MEDIUM,
                channel: ChannelType.WEB_CHAT,
                queueId: 'queue-123',
                queueName: 'Support Queue',
                agentId: null,
                agentName: null,
                categoryId: 'cat-1',
                categoryName: 'General',
                isEscalated: false,
                isSensitive: false,
                updatedAt: new Date(),
            };

            socketService.notifyCaseCreated(caseData);

            expect(mockTo).toHaveBeenCalledWith(`${ROOM_PREFIX.QUEUE}queue-123`);
            expect(mockTo).toHaveBeenCalledWith(`${ROOM_PREFIX.ROLE}${UserRole.GRO}`);
            expect(mockTo).toHaveBeenCalledWith(`${ROOM_PREFIX.ROLE}${UserRole.ADMIN}`);
        });

        it('should emit to GRO role when case is escalated', () => {
            const caseData = {
                caseId: 'case-123',
                caseNumber: 'BNF-00001',
                customerId: 'cust-1',
                customerName: 'John Doe',
                customerMobile: '9876543210',
                status: CaseStatus.ESCALATED,
                priority: CasePriority.HIGH,
                channel: ChannelType.WEB_CHAT,
                queueId: 'queue-123',
                queueName: 'Support Queue',
                agentId: null,
                agentName: null,
                categoryId: 'cat-1',
                categoryName: 'General',
                isEscalated: true,
                isSensitive: false,
                updatedAt: new Date(),
            };

            socketService.notifyCaseCreated(caseData);

            expect(mockTo).toHaveBeenCalledWith(`${ROOM_PREFIX.ROLE}${UserRole.GRO}`);
        });
    });

    describe('notifyCaseAssigned', () => {
        beforeEach(() => {
            socketService.initialize(mockIO as any);
        });

        it('should emit to case room and agent', () => {
            const assignment = {
                caseId: 'case-123',
                caseNumber: 'BNF-00001',
                agentId: 'agent-1',
                agentName: 'Agent One',
                previousAgentId: null,
                previousAgentName: null,
                assignedBy: 'gro-1',
                assignedByName: 'GRO Officer',
                timestamp: new Date(),
            };

            socketService.notifyCaseAssigned(assignment);

            expect(mockTo).toHaveBeenCalledWith(`${ROOM_PREFIX.CASE}case-123`);
            expect(mockTo).toHaveBeenCalledWith(`${ROOM_PREFIX.USER}agent-1`);
        });

        it('should emit to previous agent on reassignment', () => {
            const assignment = {
                caseId: 'case-123',
                caseNumber: 'BNF-00001',
                agentId: 'agent-2',
                agentName: 'Agent Two',
                previousAgentId: 'agent-1',
                previousAgentName: 'Agent One',
                assignedBy: 'gro-1',
                assignedByName: 'GRO Officer',
                timestamp: new Date(),
            };

            socketService.notifyCaseAssigned(assignment);

            expect(mockTo).toHaveBeenCalledWith(`${ROOM_PREFIX.USER}agent-1`);
            expect(mockTo).toHaveBeenCalledWith(`${ROOM_PREFIX.USER}agent-2`);
        });
    });

    describe('sendChatMessage', () => {
        beforeEach(() => {
            socketService.initialize(mockIO as any);
        });

        it('should emit chat message to case room', () => {
            const message = {
                id: 'msg-123',
                caseId: 'case-123',
                conversationId: 'conv-123',
                content: 'Hello',
                type: 'TEXT' as any,
                sender: { id: 'user-1', name: 'User One', type: 'AGENT' as any },
                isInternal: false,
                createdAt: new Date(),
            };

            socketService.sendChatMessage('case-123', message);

            expect(mockTo).toHaveBeenCalledWith(`${ROOM_PREFIX.CASE}case-123`);
            expect(mockEmit).toHaveBeenCalledWith('chat:message', message);
        });
    });

    describe('updatePresence', () => {
        beforeEach(() => {
            socketService.initialize(mockIO as any);
        });

        it('should notify user offline when status is OFFLINE', () => {
            socketService.updatePresence('user-1', 'User One', UserRole.AGENT, AgentStatus.OFFLINE);

            expect(mockTo).toHaveBeenCalledWith(`${ROOM_PREFIX.ROLE}${UserRole.GRO}`);
            expect(mockTo).toHaveBeenCalledWith(`${ROOM_PREFIX.ROLE}${UserRole.ADMIN}`);
            expect(mockEmit).toHaveBeenCalledWith(
                'presence:user-offline',
                expect.objectContaining({
                    userId: 'user-1',
                    status: AgentStatus.OFFLINE,
                })
            );
        });

        it('should notify status changed for non-OFFLINE status', () => {
            socketService.updatePresence(
                'user-1',
                'User One',
                UserRole.AGENT,
                AgentStatus.AVAILABLE,
                5
            );

            expect(mockEmit).toHaveBeenCalledWith(
                'presence:status-changed',
                expect.objectContaining({
                    userId: 'user-1',
                    status: AgentStatus.AVAILABLE,
                    activeCaseCount: 5,
                })
            );
        });
    });

    describe('getOnlineUserCount', () => {
        it('should return count of online users', () => {
            socketService.registerUserSocket('user-1', 'socket-1');
            socketService.registerUserSocket('user-2', 'socket-2');
            expect(socketService.getOnlineUserCount()).toBe(2);
        });
    });

    describe('getConnectedSocketCount', () => {
        it('should return total socket count', () => {
            socketService.registerUserSocket('user-1', 'socket-1');
            socketService.registerUserSocket('user-1', 'socket-2');
            socketService.registerUserSocket('user-2', 'socket-3');
            expect(socketService.getConnectedSocketCount()).toBe(3);
        });
    });
});
