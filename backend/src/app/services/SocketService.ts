import { Server as SocketServer, Socket } from 'socket.io';
import {
    ServerToClientEvents,
    ClientToServerEvents,
    InterServerEvents,
    SocketData,
    CaseEvent,
    CaseAssignmentEvent,
    CaseEscalationEvent,
    CaseNoteEvent,
    ChatMessageEvent,
    TypingEvent,
    AIResponseEvent,
    QueueCaseEvent,
    QueueStatsEvent,
    PresenceEvent,
    SLAWarningEvent,
    SLABreachEvent,
    SocketError,
    ROOM_PREFIX,
    AgentStatus,
} from '../websocket/types';
import { UserRole } from '../models';
import logger from '../common/logger';

type TypedSocketServer = SocketServer<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
>;

class SocketService {
    private io: TypedSocketServer | null = null;
    private userSocketMap: Map<string, Set<string>> = new Map();

    initialize(io: TypedSocketServer): void {
        this.io = io;
        logger.info('SocketService initialized');
    }

    getIO(): TypedSocketServer | null {
        return this.io;
    }

    isInitialized(): boolean {
        return this.io !== null;
    }

    registerUserSocket(userId: string, socketId: string): void {
        if (!this.userSocketMap.has(userId)) {
            this.userSocketMap.set(userId, new Set());
        }
        this.userSocketMap.get(userId)!.add(socketId);
    }

    unregisterUserSocket(userId: string, socketId: string): void {
        const sockets = this.userSocketMap.get(userId);
        if (sockets) {
            sockets.delete(socketId);
            if (sockets.size === 0) {
                this.userSocketMap.delete(userId);
            }
        }
    }

    getUserSocketIds(userId: string): string[] {
        return Array.from(this.userSocketMap.get(userId) || []);
    }

    isUserOnline(userId: string): boolean {
        const sockets = this.userSocketMap.get(userId);
        return sockets !== undefined && sockets.size > 0;
    }

    joinRoom(socket: Socket, room: string): void {
        socket.join(room);
        if (socket.data.joinedRooms) {
            socket.data.joinedRooms.add(room);
        }
        logger.debug({ socketId: socket.id, room }, 'Socket joined room');
    }

    leaveRoom(socket: Socket, room: string): void {
        socket.leave(room);
        if (socket.data.joinedRooms) {
            socket.data.joinedRooms.delete(room);
        }
        logger.debug({ socketId: socket.id, room }, 'Socket left room');
    }

    private getRoomName(prefix: string, id: string): string {
        return `${prefix}${id}`;
    }

    emitToUser(userId: string, event: keyof ServerToClientEvents, data: unknown): void {
        if (!this.io) return;

        const room = this.getRoomName(ROOM_PREFIX.USER, userId);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        this.io.to(room).emit(event, data as any);
        logger.debug({ userId, event }, 'Emitted to user');
    }

    emitToCase(caseId: string, event: keyof ServerToClientEvents, data: unknown): void {
        if (!this.io) return;

        const room = this.getRoomName(ROOM_PREFIX.CASE, caseId);
        const socketsInRoom = this.io.sockets.adapter.rooms.get(room);
        const socketCount = socketsInRoom?.size || 0;

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        this.io.to(room).emit(event, data as any);
        logger.info({ caseId, event, room, socketCount }, 'Emitted to case room');
    }

    emitToQueue(queueId: string, event: keyof ServerToClientEvents, data: unknown): void {
        if (!this.io) return;

        const room = this.getRoomName(ROOM_PREFIX.QUEUE, queueId);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        this.io.to(room).emit(event, data as any);
        logger.debug({ queueId, event }, 'Emitted to queue room');
    }

    emitToRole(role: UserRole, event: keyof ServerToClientEvents, data: unknown): void {
        if (!this.io) return;

        const room = this.getRoomName(ROOM_PREFIX.ROLE, role);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        this.io.to(room).emit(event, data as any);
        logger.debug({ role, event }, 'Emitted to role room');
    }

    emitToAll(event: keyof ServerToClientEvents, data: unknown): void {
        if (!this.io) return;

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        this.io.emit(event, data as any);
        logger.debug({ event }, 'Emitted to all');
    }

    emitError(socketId: string, error: SocketError): void {
        if (!this.io) return;

        this.io.to(socketId).emit('error', error);
    }

    notifyCaseCreated(caseData: CaseEvent): void {
        if (caseData.queueId) {
            this.emitToQueue(caseData.queueId, 'case:created', caseData);
        }

        this.emitToRole(UserRole.GRO, 'case:created', caseData);
        this.emitToRole(UserRole.ADMIN, 'case:created', caseData);

        if (caseData.isEscalated) {
            this.emitToRole(UserRole.GRO, 'case:created', caseData);
        }
    }

    notifyCaseUpdated(caseData: CaseEvent): void {
        this.emitToCase(caseData.caseId, 'case:updated', caseData);

        if (caseData.queueId) {
            this.emitToQueue(caseData.queueId, 'case:updated', caseData);
        }

        if (caseData.agentId) {
            this.emitToUser(caseData.agentId, 'case:updated', caseData);
        }
    }

    notifyCaseAssigned(assignment: CaseAssignmentEvent): void {
        this.emitToCase(assignment.caseId, 'case:assigned', assignment);

        this.emitToUser(assignment.agentId, 'case:assigned', assignment);

        if (assignment.previousAgentId) {
            this.emitToUser(assignment.previousAgentId, 'case:assigned', assignment);
        }
    }

    notifyCaseEscalated(escalation: CaseEscalationEvent): void {
        this.emitToCase(escalation.caseId, 'case:escalated', escalation);

        if (escalation.newAgentId) {
            this.emitToUser(escalation.newAgentId, 'case:escalated', escalation);
        }

        if (escalation.newQueueId) {
            this.emitToQueue(escalation.newQueueId, 'case:escalated', escalation);
        }

        this.emitToRole(UserRole.GRO, 'case:escalated', escalation);

        if (escalation.escalateTo === 'GRO') {
            this.emitToRole(UserRole.GRO, 'case:escalated', escalation);
        }
    }

    notifyNoteAdded(note: CaseNoteEvent): void {
        this.emitToCase(note.caseId, 'case:note-added', note);
    }

    sendChatMessage(caseId: string, message: ChatMessageEvent): void {
        this.emitToCase(caseId, 'chat:message', message);
    }

    notifyNewMessage(
        caseId: string,
        message: {
            id: string;
            caseId: string;
            conversationId: string;
            senderType: string;
            senderId: string;
            senderName: string | null;
            content: string;
            isInternal: boolean;
            attachment?: {
                id: string;
                fileName: string;
                originalName: string;
                mimeType: string;
                sizeBytes: number;
                downloadUrl: string;
            } | null;
            createdAt: Date;
        }
    ): void {
        this.emitToCase(caseId, 'chat:message', message);
    }

    sendTypingIndicator(caseId: string, typing: TypingEvent): void {
        this.emitToCase(caseId, 'chat:typing', typing);
    }

    sendAIResponse(caseId: string, response: AIResponseEvent): void {
        this.emitToCase(caseId, 'chat:ai-response', response);
    }

    notifyQueueCaseAdded(queueCase: QueueCaseEvent): void {
        this.emitToQueue(queueCase.queueId, 'queue:case-added', queueCase);
    }

    notifyQueueCaseRemoved(queueCase: QueueCaseEvent): void {
        this.emitToQueue(queueCase.queueId, 'queue:case-removed', queueCase);
    }

    notifyQueueStatsUpdated(stats: QueueStatsEvent): void {
        this.emitToQueue(stats.queueId, 'queue:stats-updated', stats);
    }

    notifyUserOnline(presence: PresenceEvent): void {
        this.emitToRole(UserRole.GRO, 'presence:user-online', presence);
        this.emitToRole(UserRole.ADMIN, 'presence:user-online', presence);
    }

    notifyUserOffline(presence: PresenceEvent): void {
        this.emitToRole(UserRole.GRO, 'presence:user-offline', presence);
        this.emitToRole(UserRole.ADMIN, 'presence:user-offline', presence);
    }

    notifyStatusChanged(presence: PresenceEvent): void {
        this.emitToRole(UserRole.GRO, 'presence:status-changed', presence);
        this.emitToRole(UserRole.ADMIN, 'presence:status-changed', presence);
    }

    updatePresence(
        userId: string,
        userName: string,
        role: UserRole,
        status: AgentStatus,
        activeCaseCount?: number
    ): void {
        const presence: PresenceEvent = {
            userId,
            userName,
            role,
            status,
            activeCaseCount,
            lastSeen: new Date(),
        };

        if (status === AgentStatus.OFFLINE) {
            this.notifyUserOffline(presence);
        } else {
            this.notifyStatusChanged(presence);
        }
    }

    notifySLAWarning(warning: SLAWarningEvent): void {
        this.emitToCase(warning.caseId, 'notification:sla-warning', warning);

        if (warning.agentId) {
            this.emitToUser(warning.agentId, 'notification:sla-warning', warning);
        }

        if (warning.groId) {
            this.emitToUser(warning.groId, 'notification:sla-warning', warning);
        }

        this.emitToRole(UserRole.GRO, 'notification:sla-warning', warning);
    }

    notifySLABreach(breach: SLABreachEvent): void {
        this.emitToCase(breach.caseId, 'notification:sla-breach', breach);

        if (breach.agentId) {
            this.emitToUser(breach.agentId, 'notification:sla-breach', breach);
        }

        if (breach.queueId) {
            this.emitToQueue(breach.queueId, 'notification:sla-breach', breach);
        }

        this.emitToRole(UserRole.GRO, 'notification:sla-breach', breach);
        this.emitToRole(UserRole.GRO, 'notification:sla-breach', breach);
    }

    getOnlineUserCount(): number {
        return this.userSocketMap.size;
    }

    getConnectedSocketCount(): number {
        let count = 0;
        for (const sockets of this.userSocketMap.values()) {
            count += sockets.size;
        }
        return count;
    }

    /**
     * Join a document room for real-time status updates.
     * Room name: document:{documentId}
     */
    joinDocumentRoom(socket: Socket, documentId: string): void {
        const roomName = this.getRoomName(ROOM_PREFIX.DOCUMENT, documentId);
        socket.join(roomName);
        logger.debug({ socketId: socket.id, documentId, roomName }, 'Socket joined document room');
    }

    /**
     * Leave a document room.
     */
    leaveDocumentRoom(socket: Socket, documentId: string): void {
        const roomName = this.getRoomName(ROOM_PREFIX.DOCUMENT, documentId);
        socket.leave(roomName);
        logger.debug({ socketId: socket.id, documentId, roomName }, 'Socket left document room');
    }

    /**
     * Emit event to all sockets in a document room.
     */
    emitToDocumentRoom(documentId: string, event: keyof ServerToClientEvents, data: unknown): void {
        if (!this.io) return;

        const roomName = this.getRoomName(ROOM_PREFIX.DOCUMENT, documentId);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        this.io.to(roomName).emit(event, data as any);
        logger.debug({ documentId, event, roomName }, 'Emitted to document room');
    }
}

export const socketService = new SocketService();
