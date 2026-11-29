/**
 * Document Status Handler
 *
 * Handles incoming document status updates from AI-Engine worker:
 * 1. Updates document status in database
 * 2. Emits Socket.io event to document room for real-time UI updates
 */

import { documentRepository } from '../repositories/DocumentRepository';
import { DocumentStatus } from '../models/Document';
import { socketService } from './SocketService';
import logger from '../common/logger';
import { DocumentStatusPayload, DocumentStatusSocketEvent } from '../types/document.types';

class DocumentStatusHandler {
    /**
     * Handle status update from AI-Engine worker.
     */
    async handleStatusUpdate(payload: DocumentStatusPayload): Promise<void> {
        const { document_id, status, chunk_count, error_message, processed_at } = payload;

        logger.info({ document_id, status }, 'Processing document status update');

        // 1. Update document in database
        try {
            await documentRepository.updateStatus(document_id, {
                status: status as DocumentStatus,
                chunkCount: chunk_count,
                errorMessage: error_message,
                processedAt: processed_at ? new Date(processed_at) : new Date(),
            });

            logger.info({ document_id, status }, 'Document status updated in DB');
        } catch (error) {
            logger.error({ document_id, status, error }, 'Failed to update document status in DB');
            // Continue to emit socket event even if DB update fails
        }

        // 2. Emit Socket.io event to document room
        try {
            const socketPayload: DocumentStatusSocketEvent = {
                documentId: document_id,
                status,
                chunkCount: chunk_count,
                errorMessage: error_message,
                processedAt: processed_at,
            };

            socketService.emitToDocumentRoom(document_id, 'document:status', socketPayload);

            logger.debug({ document_id, status }, 'Emitted socket event for document status');
        } catch (error) {
            logger.error({ document_id, error }, 'Failed to emit socket event');
        }
    }
}

export const documentStatusHandler = new DocumentStatusHandler();
