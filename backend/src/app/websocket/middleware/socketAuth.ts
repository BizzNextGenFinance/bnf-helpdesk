import { Socket } from 'socket.io';
import { tokenService } from '../../services/TokenService';
import { SocketUser, SocketData } from '../types';
import logger from '../../common/logger';

export interface AuthenticatedSocket extends Socket {
    data: SocketData;
}

export const socketAuthMiddleware = async (
    socket: Socket,
    next: (err?: Error) => void
): Promise<void> => {
    try {
        const token =
            socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];

        if (!token) {
            logger.debug(
                { socketId: socket.id },
                'WebSocket connection rejected: No token provided'
            );
            return next(new Error('AE-WS001: Authentication required'));
        }

        const isBlacklisted = await tokenService.isTokenBlacklisted(token);
        if (isBlacklisted) {
            logger.debug(
                { socketId: socket.id },
                'WebSocket connection rejected: Token blacklisted'
            );
            return next(new Error('AE-WS001: Token has been revoked'));
        }

        const decoded = tokenService.verifyAccessToken(token);

        const user: SocketUser = {
            id: decoded.sub,
            email: decoded.email,
            role: decoded.role,
            name: decoded.name,
        };

        socket.data = {
            user,
            joinedRooms: new Set<string>(),
            connectedAt: new Date(),
            lastHeartbeat: new Date(),
        };

        logger.info(
            { socketId: socket.id, userId: user.id, role: user.role },
            'WebSocket authenticated successfully'
        );

        next();
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        logger.debug(
            { socketId: socket.id, error: errorMessage },
            'WebSocket authentication failed'
        );

        if (errorMessage.includes('expired')) {
            return next(new Error('AE-WS001: Token expired'));
        }

        next(new Error('AE-WS001: Invalid token'));
    }
};
