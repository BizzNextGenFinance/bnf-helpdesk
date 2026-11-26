import { Socket } from 'socket.io';
import { tokenService } from '../../services/TokenService';
import { SocketUser, SocketData } from '../types';
import logger from '../../common/logger';
import { env } from '../../common/config';

export interface AuthenticatedSocket extends Socket {
    data: SocketData;
}

// Parse cookies from header
const parseCookies = (cookieHeader: string | undefined): Record<string, string> => {
    if (!cookieHeader) return {};
    return cookieHeader.split(';').reduce(
        (acc, cookie) => {
            const [key, value] = cookie.trim().split('=');
            if (key && value) acc[key] = value;
            return acc;
        },
        {} as Record<string, string>
    );
};

export const socketAuthMiddleware = async (
    socket: Socket,
    next: (err?: Error) => void
): Promise<void> => {
    try {
        // Try multiple sources: auth object first (for customer tokens), then cookie, then header
        // Prioritizing auth.token allows customer WebChat to authenticate even when
        // agent cookies exist in the same browser session
        const cookies = parseCookies(socket.handshake.headers.cookie);
        const token =
            socket.handshake.auth.token ||
            cookies[env.cookie.accessToken.name] ||
            socket.handshake.headers.authorization?.split(' ')[1];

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

        // Customer JWTs use 'customerId' as sub and 'mobile' instead of 'email'
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const raw = decoded as any;
        const user: SocketUser = {
            id: decoded.sub || raw.customerId,
            email: decoded.email || raw.mobile || '',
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
