/**
 * Knowledge Base API Service
 *
 * API calls for document management.
 */

import ApiService from "./api.service";
import URLS from "../common/utils/apiUrls";

export const knowledgeService = {
    /**
     * Upload a document
     * @param {File} file - The file to upload
     * @param {Object} metadata - { title, category?, tags? }
     * @param {Function} onProgress - Upload progress callback
     * @returns {Promise<Object>}
     */
    async uploadDocument(file, metadata, onProgress) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("title", metadata.title);
        if (metadata.category) {
            formData.append("category", metadata.category);
        }
        if (metadata.tags?.length) {
            metadata.tags.forEach((tag) => formData.append("tags", tag));
        }

        const response = await ApiService.postForm(URLS.knowledgeDocuments, formData, {
            onUploadProgress: (progressEvent) => {
                const percent = Math.round(
                    (progressEvent.loaded * 100) / progressEvent.total
                );
                onProgress?.(percent);
            },
        });

        return response.data.data;
    },

    /**
     * Get list of documents
     * @param {Object} params - { status?, category?, page?, limit? }
     * @returns {Promise<{ data: Array, pagination: Object }>}
     */
    async getDocuments(params = {}) {
        const response = await ApiService.get(URLS.knowledgeDocuments, { params });
        return response.data;
    },

    /**
     * Get single document by ID
     * @param {string} id
     * @returns {Promise<Object>}
     */
    async getDocument(id) {
        const response = await ApiService.get(URLS.knowledgeDocument(id));
        return response.data.data;
    },

    /**
     * Delete a document
     * @param {string} id
     * @returns {Promise<void>}
     */
    async deleteDocument(id) {
        await ApiService.delete(URLS.knowledgeDocument(id));
    },

    /**
     * Retry a failed document
     * @param {string} id
     * @returns {Promise<Object>}
     */
    async retryDocument(id) {
        const response = await ApiService.post(URLS.knowledgeDocumentRetry(id));
        return response.data.data;
    },

    /**
     * Get document statistics
     * @returns {Promise<{ PENDING: number, PROCESSING: number, COMPLETED: number, FAILED: number }>}
     */
    async getStats() {
        const response = await ApiService.get(URLS.knowledgeDocumentStats);
        return response.data.data;
    },

    /**
     * Get presigned download URL for a document
     * @param {string} id
     * @returns {Promise<{ url: string, filename: string, contentType: string, expiresIn: number }>}
     */
    async getDownloadUrl(id) {
        const response = await ApiService.get(URLS.knowledgeDocumentDownload(id));
        return response.data.data;
    },
};

export default knowledgeService;
