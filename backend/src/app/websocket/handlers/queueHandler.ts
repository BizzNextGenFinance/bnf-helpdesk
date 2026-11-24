import { Socket } from 'socket.io';
import { ROOM_PREFIX, SocketData } from '../types';
import { socketService } from '../../services/SocketService';
import { queueRepository, queueMemberRepository } from '../../repositories';
import { UserRole } from '../../models';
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
