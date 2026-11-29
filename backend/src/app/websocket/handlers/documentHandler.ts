/**
 * Document WebSocket Handler
 *
 * Handles socket events for document room management.
 * Allows clients to subscribe/unsubscribe to real-time
 * document processing status updates.
 */

import { Socket } from 'socket.io';
import { SocketData } from '../types';
import { socketService } from '../../services/SocketService';
import { UserRole } from '../../models';
import logger from '../../common/logger';

type AuthenticatedSocket = Socket<
    Record<string, unknown>,
    Record<string, unknown>,
    Record<string, unknown>,
    SocketData
>;

/**
 * Check if user can subscribe to document status updates.
 * Only ADMIN users can access knowledge base documents.
 */
const canAccessDocument = (socket: AuthenticatedSocket): boolean => {
    const user = socket.data.user;
    return user.role === UserRole.ADMIN;
};

export const registerDocumentHandlers = (socket: AuthenticatedSocket): void => {
    socket.on('join:document', (data: { documentId: string }) => {
        try {
            const { documentId } = data;

            if (!documentId || typeof documentId !== 'string') {
                socketService.emitError(socket.id, {
                    code: 'AE-WS003',
                    message: 'Document ID is required',
                });
                return;
            }

            if (!canAccessDocument(socket)) {
                socketService.emitError(socket.id, {
                    code: 'AE-WS002',
                    message: 'Not authorized to subscribe to document updates',
                });
                return;
            }

            socketService.joinDocumentRoom(socket, documentId);

            logger.info(
                { userId: socket.data.user.id, documentId },
                'User joined document room'
            );
        } catch (error) {
            logger.error(
                { error, userId: socket.data.user.id },
                'Error joining document room'
            );
            socketService.emitError(socket.id, {
                code: 'AE-WS005',
                message: 'Failed to join document room',
            });
        }
    });

    socket.on('leave:document', (data: { documentId: string }) => {
        const { documentId } = data;

        if (!documentId || typeof documentId !== 'string') return;

        socketService.leaveDocumentRoom(socket, documentId);

        logger.info(
            { userId: socket.data.user.id, documentId },
            'User left document room'
        );
    });
};
