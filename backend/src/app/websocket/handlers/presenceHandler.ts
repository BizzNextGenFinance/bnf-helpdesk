import { Socket } from 'socket.io';
import {
    AgentStatus,
    ROOM_PREFIX,
    SocketData,
    PresenceEvent,
    OnlineAgentsResponse,
} from '../types';
import { socketService } from '../../services/SocketService';
import { agentPresenceRepository, caseRepository, queueMemberRepository } from '../../repositories';
import { AgentPresenceStatus, UserRole, CaseStatus } from '../../models';
import logger from '../../common/logger';

type AuthenticatedSocket = Socket<
    Record<string, unknown>,
    Record<string, unknown>,
    Record<string, unknown>,
    SocketData
>;

const mapAgentStatus = (status: AgentStatus): AgentPresenceStatus => {
    switch (status) {
        case AgentStatus.AVAILABLE:
            return AgentPresenceStatus.AVAILABLE;
        case AgentStatus.BUSY:
            return AgentPresenceStatus.BUSY;
        case AgentStatus.AWAY:
            return AgentPresenceStatus.AWAY;
        case AgentStatus.OFFLINE:
        default:
            return AgentPresenceStatus.OFFLINE;
    }
};

const mapPresenceStatus = (status: AgentPresenceStatus): AgentStatus => {
    switch (status) {
        case AgentPresenceStatus.AVAILABLE:
            return AgentStatus.AVAILABLE;
        case AgentPresenceStatus.BUSY:
            return AgentStatus.BUSY;
        case AgentPresenceStatus.AWAY:
            return AgentStatus.AWAY;
        case AgentPresenceStatus.OFFLINE:
        default:
            return AgentStatus.OFFLINE;
    }
};

export const registerPresenceHandlers = (socket: AuthenticatedSocket): void => {
    socket.on('presence:status', async (data: { status: AgentStatus }) => {
        try {
            const { status } = data;
            const user = socket.data.user;

            if (!Object.values(AgentStatus).includes(status)) {
                socketService.emitError(socket.id, {
                    code: 'AE-WS003',
                    message: 'Invalid presence status',
                });
                return;
            }

            await agentPresenceRepository.updateStatus(user.id, mapAgentStatus(status));

            const activeCaseCount = await caseRepository.countByAssignedUser(user.id, [
                CaseStatus.ASSIGNED,
                CaseStatus.IN_PROGRESS,
                CaseStatus.AWAIT_CUSTOMER,
                CaseStatus.AWAIT_INTERNAL,
                CaseStatus.AWAIT_EXTERNAL,
            ]);

            const presenceEvent: PresenceEvent = {
                userId: user.id,
                userName: user.name,
                role: user.role,
                status,
                activeCaseCount,
                lastSeen: new Date(),
            };

            socketService.notifyStatusChanged(presenceEvent);

            logger.info({ userId: user.id, status }, 'User status changed');
        } catch (error) {
            logger.error({ error, userId: socket.data.user.id }, 'Error updating presence status');
        }
    });

    socket.on('presence:heartbeat', async () => {
        try {
            const user = socket.data.user;

            await agentPresenceRepository.updateHeartbeat(user.id);
            socket.data.lastHeartbeat = new Date();

            logger.debug({ userId: user.id }, 'Heartbeat received');
        } catch (error) {
            logger.error({ error, userId: socket.data.user.id }, 'Error updating heartbeat');
        }
    });

    socket.on(
        'presence:get-online',
        async (
            data: { queueId?: string },
            callback?: (response: OnlineAgentsResponse | { error: string }) => void
        ) => {
            try {
                const { queueId } = data;
                const user = socket.data.user;

                if (
                    user.role !== UserRole.ADMIN &&
                    user.role !== UserRole.GRO
                ) {
                    if (callback) {
                        callback({ error: 'Not authorized to view online agents' });
                    }
                    return;
                }

                const onlineAgents = await agentPresenceRepository.findOnlineAgents();
                let agents: PresenceEvent[] = [];

                for (const presence of onlineAgents) {
                    const presenceUser = (
                        presence as unknown as {
                            user?: {
                                id: string;
                                firstName: string;
                                lastName: string;
                                role: UserRole;
                            };
                        }
                    ).user;
                    if (presenceUser) {
                        agents.push({
                            userId: presenceUser.id,
                            userName: `${presenceUser.firstName} ${presenceUser.lastName}`,
                            role: presenceUser.role,
                            status: mapPresenceStatus(presence.status),
                            activeCaseCount: presence.activeCaseCount,
                            lastSeen: presence.lastHeartbeat,
                        });
                    }
                }

                if (queueId) {
                    const queueMembers = await queueMemberRepository.findMembersByQueue(queueId);
                    const memberIds = queueMembers.map((m) => m.id);
                    agents = agents.filter((a) => memberIds.includes(a.userId));
                }

                const response: OnlineAgentsResponse = {
                    agents,
                    queueId,
                };

                if (callback) {
                    callback(response);
                }

                logger.debug(
                    { userId: user.id, queueId, agentCount: agents.length },
                    'Online agents retrieved'
                );
            } catch (error) {
                logger.error(
                    { error, userId: socket.data.user.id },
                    'Error retrieving online agents'
                );
                if (callback) {
                    callback({ error: 'Failed to retrieve online agents' });
                }
            }
        }
    );
};

export const handleUserConnect = async (socket: AuthenticatedSocket): Promise<void> => {
    const user = socket.data.user;

    // Customers are not in the users table — skip presence/queue setup
    if ((user.role as string) === 'CUSTOMER') {
        socketService.registerUserSocket(user.id, socket.id);
        logger.info({ userId: user.id, socketId: socket.id }, 'Customer socket connected');
        return;
    }

    try {
        const userRoom = `${ROOM_PREFIX.USER}${user.id}`;
        socketService.joinRoom(socket, userRoom);

        const roleRoom = `${ROOM_PREFIX.ROLE}${user.role}`;
        socketService.joinRoom(socket, roleRoom);

        socketService.registerUserSocket(user.id, socket.id);

        await agentPresenceRepository.setOnline(user.id, socket.id);

        const activeCaseCount = await caseRepository.countByAssignedUser(user.id, [
            CaseStatus.ASSIGNED,
            CaseStatus.IN_PROGRESS,
            CaseStatus.AWAIT_CUSTOMER,
            CaseStatus.AWAIT_INTERNAL,
            CaseStatus.AWAIT_EXTERNAL,
        ]);

        await agentPresenceRepository.updateActiveCaseCount(user.id, activeCaseCount);

        const presenceEvent: PresenceEvent = {
            userId: user.id,
            userName: user.name,
            role: user.role,
            status: AgentStatus.AVAILABLE,
            activeCaseCount,
            lastSeen: new Date(),
        };

        socketService.notifyUserOnline(presenceEvent);

        logger.info(
            { userId: user.id, socketId: socket.id, role: user.role },
            'User connected and presence set to online'
        );
    } catch (error) {
        logger.error({ error, userId: user.id }, 'Error handling user connect');
    }
};

export const handleUserDisconnect = async (socket: AuthenticatedSocket): Promise<void> => {
    const user = socket.data.user;

    if ((user.role as string) === 'CUSTOMER') {
        socketService.unregisterUserSocket(user.id, socket.id);
        logger.info({ userId: user.id, socketId: socket.id }, 'Customer socket disconnected');
        return;
    }

    try {
        socketService.unregisterUserSocket(user.id, socket.id);

        const isStillOnline = socketService.isUserOnline(user.id);

        if (!isStillOnline) {
            await agentPresenceRepository.setOffline(user.id);

            const presenceEvent: PresenceEvent = {
                userId: user.id,
                userName: user.name,
                role: user.role,
                status: AgentStatus.OFFLINE,
                lastSeen: new Date(),
            };

            socketService.notifyUserOffline(presenceEvent);
        }

        logger.info(
            { userId: user.id, socketId: socket.id, stillOnline: isStillOnline },
            'User socket disconnected'
        );
    } catch (error) {
        logger.error({ error, userId: user.id }, 'Error handling user disconnect');
    }
};

export const getOnlineAgentsForQueue = async (_queueId: string): Promise<PresenceEvent[]> => {
    const onlineAgents = await agentPresenceRepository.findOnlineAgents();

    const queueAgents: PresenceEvent[] = [];

    for (const presence of onlineAgents) {
        const user = (
            presence as unknown as {
                user?: { id: string; firstName: string; lastName: string; role: UserRole };
            }
        ).user;
        if (user) {
            queueAgents.push({
                userId: user.id,
                userName: `${user.firstName} ${user.lastName}`,
                role: user.role,
                status: mapPresenceStatus(presence.status),
                activeCaseCount: presence.activeCaseCount,
                lastSeen: presence.lastHeartbeat,
            });
        }
    }

    return queueAgents;
};
