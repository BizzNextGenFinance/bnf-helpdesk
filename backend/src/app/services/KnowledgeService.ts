import { v4 as uuidv4 } from 'uuid';
import { Document, DocumentStatus, DocumentFileType, DocumentCategory } from '../models/Document';
import {
    documentRepository,
    DocumentFilterDto,
    UpdateStatusDto,
} from '../repositories/DocumentRepository';
import { PaginationParams, PaginatedResult } from '../repositories/BaseRepository';
import { s3Service } from './S3Service';
import { redisStreamService } from './RedisStreamService';
import { NotFound, BusinessError } from '../common/error';
import { env } from '../common/config';
import logger from '../common/logger';

const serviceLogger = logger.child({ context: 'knowledge-service' });

export interface UploadDocumentDto {
    title: string;
    category?: DocumentCategory;
    tags?: string[];
}

export interface UploadedFile {
    buffer: Buffer;
    originalname: string;
    mimetype: string;
    size: number;
}

const MIME_TO_FILE_TYPE: Record<string, DocumentFileType> = {
    'application/pdf': DocumentFileType.PDF,
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
        DocumentFileType.DOCX,
};

interface QueueJobParams {
    documentId: string;
    s3Key: string;
    fileType: DocumentFileType;
    title: string;
    category: DocumentCategory | null;
    tags: string[];
}

class KnowledgeService {
    /**
     * Queue document for embedding processing
     * Used by both upload and retry flows
     */
    private async queueDocumentForProcessing(params: QueueJobParams): Promise<void> {
        const { documentId, s3Key, fileType, title, category, tags } = params;

        try {
            const presignedUrl = await s3Service.getPresignedUrl(s3Key, 900);

            await redisStreamService.pushEmbeddingJob({
                jobType: 'PROCESS_DOCUMENT',
                documentId,
                s3PresignedUrl: presignedUrl,
                fileType,
                title,
                category,
                tags,
            });

            serviceLogger.info({ documentId, title }, 'Document queued for processing');
        } catch (error) {
            serviceLogger.error({ error, documentId }, 'Failed to queue document');

            await documentRepository.updateStatus(documentId, {
                status: DocumentStatus.FAILED,
                errorMessage: 'Failed to queue document for processing',
            });

            throw new BusinessError('Failed to queue document for processing', 'AE-KB007');
        }
    }

    async uploadDocument(
        file: UploadedFile,
        metadata: UploadDocumentDto,
        uploadedBy: string
    ): Promise<Document> {
        const fileType = MIME_TO_FILE_TYPE[file.mimetype];
        if (!fileType) {
            throw new BusinessError('Invalid file type. Only PDF and DOCX allowed', 'AE-KB002');
        }

        if (file.size > env.knowledge.maxFileSize) {
            throw new BusinessError(
                `File too large. Maximum ${env.knowledge.maxFileSize / (1024 * 1024)}MB allowed`,
                'AE-KB003'
            );
        }

        const documentId = uuidv4();
        const s3Key = `knowledge/${documentId}/${file.originalname}`;

        // Upload to S3
        try {
            await s3Service.uploadFile(file.buffer, s3Key, file.mimetype);
        } catch (error) {
            serviceLogger.error({ error, documentId }, 'S3 upload failed');
            throw new BusinessError('S3 upload failed', 'AE-KB004');
        }

        // Create document record
        const document = await documentRepository.create({
            id: documentId,
            title: metadata.title,
            originalFilename: file.originalname,
            s3Key,
            fileType,
            fileSize: file.size,
            category: metadata.category || null,
            tags: metadata.tags || [],
            status: DocumentStatus.PENDING,
            uploadedBy,
        });

        // Queue for processing
        await this.queueDocumentForProcessing({
            documentId: document.id,
            s3Key,
            fileType,
            title: metadata.title,
            category: metadata.category || null,
            tags: metadata.tags || [],
        });

        return document;
    }

    async getDocument(id: string): Promise<Document> {
        const document = await documentRepository.findByIdWithUploader(id);
        if (!document) {
            throw new NotFound('Document not found', 'AE-KB005');
        }
        return document;
    }

    async listDocuments(
        filters: DocumentFilterDto,
        pagination: PaginationParams
    ): Promise<PaginatedResult<Document>> {
        return documentRepository.findAllPaginated(filters, {
            page: pagination.page || 1,
            pageSize: pagination.pageSize || 20,
            sortBy: pagination.sortBy || 'createdAt',
            sortOrder: pagination.sortOrder || 'desc',
        });
    }

    async deleteDocument(id: string): Promise<void> {
        const document = await documentRepository.findById(id);
        if (!document) {
            throw new NotFound('Document not found', 'AE-KB005');
        }

        // Delete from S3
        try {
            await s3Service.deleteFile(document.s3Key);
        } catch (error) {
            serviceLogger.error(
                { error, documentId: id, s3Key: document.s3Key },
                'S3 delete failed'
            );
            // Continue with database deletion even if S3 fails
        }

        // Delete from database
        await documentRepository.delete(id);

        serviceLogger.info({ documentId: id }, 'Document deleted');
    }

    async retryDocument(id: string): Promise<Document> {
        const document = await documentRepository.findById(id);
        if (!document) {
            throw new NotFound('Document not found', 'AE-KB005');
        }

        if (document.status !== DocumentStatus.FAILED) {
            throw new BusinessError(
                `Cannot retry document with status: ${document.status}`,
                'AE-KB006'
            );
        }

        // Reset status to PENDING
        await documentRepository.updateStatus(id, {
            status: DocumentStatus.PENDING,
            errorMessage: null,
        });

        // Queue for processing again
        await this.queueDocumentForProcessing({
            documentId: document.id,
            s3Key: document.s3Key,
            fileType: document.fileType,
            title: document.title,
            category: document.category,
            tags: document.tags,
        });

        return (await documentRepository.findById(id))!;
    }

    async updateDocumentStatus(
        documentId: string,
        status: DocumentStatus,
        extras?: { errorMessage?: string; chunkCount?: number }
    ): Promise<Document | null> {
        const updateData: UpdateStatusDto = {
            status,
            errorMessage: extras?.errorMessage || null,
            chunkCount: extras?.chunkCount || null,
            processedAt:
                status === DocumentStatus.COMPLETED || status === DocumentStatus.FAILED
                    ? new Date()
                    : null,
        };

        const document = await documentRepository.updateStatus(documentId, updateData);

        if (document) {
            serviceLogger.info(
                { documentId, status, chunkCount: extras?.chunkCount },
                'Document status updated'
            );
        }

        return document;
    }

    async getDocumentStats(): Promise<Record<DocumentStatus, number>> {
        return documentRepository.countByStatus();
    }
}

export const knowledgeService = new KnowledgeService();
