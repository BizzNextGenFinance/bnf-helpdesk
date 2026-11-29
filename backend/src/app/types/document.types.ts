/**
 * Document Status Types
 *
 * Types for real-time document processing status updates
 * between AI-Engine worker and Backend via Redis Pub/Sub.
 */

/**
 * Payload received from AI-Engine worker via Redis Pub/Sub.
 * Channel: knowledge:document:status:{document_id}
 */
export interface DocumentStatusPayload {
    document_id: string;
    status: 'PROCESSING' | 'COMPLETED' | 'FAILED';
    chunk_count: number | null;
    error_message: string | null;
    processed_at: string;
}

/**
 * Payload emitted to Frontend via Socket.io.
 * Event: document:status
 */
export interface DocumentStatusSocketEvent {
    documentId: string;
    status: 'PROCESSING' | 'COMPLETED' | 'FAILED';
    chunkCount: number | null;
    errorMessage: string | null;
    processedAt: string;
}
