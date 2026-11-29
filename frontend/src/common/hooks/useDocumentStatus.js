/**
 * useDocumentStatus Hook
 *
 * Subscribe to real-time document processing status updates.
 * Automatically joins/leaves Socket.io document room on mount/unmount.
 */

import { useEffect, useState, useCallback, useRef } from 'react';
import socketService from '../../services/socket.service';

/**
 * @typedef {Object} DocumentStatus
 * @property {string} documentId
 * @property {'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED'} status
 * @property {number | null} chunkCount
 * @property {string | null} errorMessage
 * @property {string | null} processedAt
 */

/**
 * @typedef {Object} UseDocumentStatusOptions
 * @property {(status: DocumentStatus) => void} [onStatusChange]
 */

/**
 * Hook for subscribing to document processing status updates.
 *
 * @param {string | null} documentId - Document ID to subscribe to
 * @param {UseDocumentStatusOptions} [options] - Options including callbacks
 * @returns {{
 *   status: DocumentStatus | null,
 *   isConnected: boolean,
 *   isProcessing: boolean,
 *   isCompleted: boolean,
 *   isFailed: boolean
 * }}
 */
export function useDocumentStatus(documentId, options = {}) {
    const [status, setStatus] = useState(null);
    const [isConnected, setIsConnected] = useState(false);
    const onStatusChangeRef = useRef(options.onStatusChange);

    // Keep callback ref updated
    useEffect(() => {
        onStatusChangeRef.current = options.onStatusChange;
    }, [options.onStatusChange]);

    useEffect(() => {
        if (!documentId) return;

        const socket = socketService.socket;
        if (!socket) return;

        // Join document room
        socket.emit('join:document', { documentId });
        setIsConnected(true);

        // Listen for status updates
        const handleStatus = (data) => {
            if (data.documentId === documentId) {
                setStatus(data);
                onStatusChangeRef.current?.(data);
            }
        };

        socket.on('document:status', handleStatus);

        // Cleanup
        return () => {
            socket.emit('leave:document', { documentId });
            socket.off('document:status', handleStatus);
            setIsConnected(false);
        };
    }, [documentId]);

    return {
        status,
        isConnected,
        isProcessing: status?.status === 'PROCESSING',
        isCompleted: status?.status === 'COMPLETED',
        isFailed: status?.status === 'FAILED',
    };
}

export default useDocumentStatus;
