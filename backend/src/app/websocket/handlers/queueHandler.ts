import { Socket } from 'socket.io';
import { ROOM_PREFIX, SocketData, QueueStatsEvent } from '../types';
import { socketService } from '../../services/SocketService';
import {
    queueRepository,
    queueMemberRepository,
    caseRepository,
    agentPresenceRepository,
} from '../../repositories';
import { UserRole, CaseStatus, AgentPresenceStatus } from '../../models';
import logger from '../../common/logger';

type AuthenticatedSocket = Socket<
    Record<string, unknown>,
    Record<string, unknown>,
    Record<string, unknown>,
    SocketData
>;

const canAccessQueue = async (socket: AuthenticatedSocket, queueId: string): Promise<boolean> => {
    const user = socket.data.user;

    if (user.role === UserRole.ADMIN || user.role === UserRole.GRO) {
        return true;
    }

    const queue = await queueRepository.findById(queueId);
    if (!queue) return false;

    if (user.role === UserRole.SUPERVISOR || user.role === UserRole.AGENT) {
        const isMember = await queueMemberRepository.isMember(queueId, user.id);
        return isMember;
    }

    return false;
};

export const registerQueueHandlers = (socket: AuthenticatedSocket): void => {
    socket.on('queue:join', async (data: { queueId: string }) => {
        try {
            const { queueId } = data;

            if (!queueId) {
                socketService.emitError(socket.id, {
                    code: 'AE-WS003',
                    message: 'Queue ID is required',
                });
                return;
            }

            const hasAccess = await canAccessQueue(socket, queueId);
            if (!hasAccess) {
                socketService.emitError(socket.id, {
                    code: 'AE-WS002',
                    message: 'Not authorized to join this queue room',
                });
                return;
            }

            const room = `${ROOM_PREFIX.QUEUE}${queueId}`;
            socketService.joinRoom(socket, room);

            logger.info({ userId: socket.data.user.id, queueId }, 'User joined queue room');
        } catch (error) {
            logger.error({ error, userId: socket.data.user.id }, 'Error joining queue room');
            socketService.emitError(socket.id, {
                code: 'AE-WS005',
                message: 'Failed to join queue room',
            });
        }
    });

    socket.on('queue:leave', (data: { queueId: string }) => {
        const { queueId } = data;

        if (!queueId) return;

        const room = `${ROOM_PREFIX.QUEUE}${queueId}`;
        socketService.leaveRoom(socket, room);

        logger.info({ userId: socket.data.user.id, queueId }, 'User left queue room');
    });

    socket.on(
        'queue:get-stats',
        async (
            data: { queueId: string },
            callback?: (response: QueueStatsEvent | { error: string }) => void
        ) => {
            try {
                const { queueId } = data;
                const user = socket.data.user;

                if (!queueId) {
                    if (callback) {
                        callback({ error: 'Queue ID is required' });
                    }
                    return;
                }

                const hasAccess = await canAccessQueue(socket, queueId);
                if (!hasAccess) {
                    if (callback) {
                        callback({ error: 'Not authorized to access this queue' });
                    }
                    return;
                }

                const queue = await queueRepository.findById(queueId);
                if (!queue) {
                    if (callback) {
                        callback({ error: 'Queue not found' });
                    }
                    return;
                }

                const cases = await caseRepository.findByQueue(queueId);
                const totalCases = cases.length;
                const newCases = cases.filter((c) => c.status === CaseStatus.NEW).length;
                const inProgressCases = cases.filter(
                    (c) =>
                        c.status === CaseStatus.IN_PROGRESS ||
                        c.status === CaseStatus.ASSIGNED ||
                        c.status === CaseStatus.ACKNOWLEDGED
                ).length;
                const escalatedCases = cases.filter((c) => c.isEscalated).length;

                const queueMembers = await queueMemberRepository.findMembersByQueue(queueId);
                const memberIds = queueMembers.map((m) => m.id);

                const onlineAgents = await agentPresenceRepository.findOnlineAgents();
                const queueOnlineAgents = onlineAgents.filter(
                    (p) => p.userId && memberIds.includes(p.userId)
                );
                const availableAgents = queueOnlineAgents.filter(
                    (p) => p.status === AgentPresenceStatus.AVAILABLE
                ).length;

                const createdAts = cases
                    .filter((c) => c.status === CaseStatus.NEW && !c.assignedTo)
                    .map((c) => c.createdAt.getTime());
                const avgWaitTimeMinutes =
                    createdAts.length > 0
                        ? Math.round(
                              (Date.now() -
                                  createdAts.reduce((a, b) => a + b, 0) / createdAts.length) /
                                  60000
                          )
                        : 0;

                const stats: QueueStatsEvent = {
                    queueId,
                    queueName: queue.name,
                    totalCases,
                    newCases,
                    inProgressCases,
                    escalatedCases,
                    avgWaitTimeMinutes,
                    onlineAgents: queueOnlineAgents.length,
                    availableAgents,
                };

                if (callback) {
                    callback(stats);
                }

                logger.debug({ userId: user.id, queueId }, 'Queue stats retrieved');
            } catch (error) {
                logger.error(
                    { error, userId: socket.data.user.id },
                    'Error retrieving queue stats'
                );
                if (callback) {
                    callback({ error: 'Failed to retrieve queue stats' });
                }
            }
        }
    );
};

export const joinUserQueues = async (socket: AuthenticatedSocket): Promise<void> => {
    const user = socket.data.user;

    try {
        if (user.role === UserRole.ADMIN || user.role === UserRole.GRO) {
            const queues = await queueRepository.findActive();
            for (const queue of queues) {
                const room = `${ROOM_PREFIX.QUEUE}${queue.id}`;
                socketService.joinRoom(socket, room);
            }
            logger.debug(
                { userId: user.id, queueCount: queues.length },
                'Admin/GRO joined all queue rooms'
            );
            return;
        }

        const queues = await queueMemberRepository.findQueuesByMember(user.id);
        for (const queue of queues) {
            const room = `${ROOM_PREFIX.QUEUE}${queue.id}`;
            socketService.joinRoom(socket, room);
        }

        logger.debug(
            { userId: user.id, queueCount: queues.length },
            'User joined their queue rooms'
        );
    } catch (error) {
        logger.error({ error, userId: user.id }, 'Error auto-joining queue rooms');
    }
};
