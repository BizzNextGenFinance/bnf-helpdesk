import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import { storageService, IStorageService } from './storage';
import { attachmentRepository } from '../repositories';
import { conversationRepository } from '../repositories';
import { UploaderType, AttachmentSourceChannel } from '../models/enums';
import { env } from '../common/config';
import { BusinessError } from '../common/error';
import logger from '../common/logger';

const serviceLogger = logger.child({ context: 'attachment-ingestion' });

export interface AttachmentIngestionInput {
    file: Buffer;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    channel: AttachmentSourceChannel;
    conversationId?: string;
    messageId?: string;
    caseId?: string;
    uploadedByType: UploaderType;
    uploadedById?: string;
}

export interface AttachmentIngestionResult {
    success: boolean;
    attachmentId?: string;
    downloadUrl?: string;
    error?: string;
    errorCode?: string;
}

class AttachmentIngestionService {
    private storage: IStorageService;

    constructor() {
        this.storage = storageService;
    }

    async ingest(input: AttachmentIngestionInput): Promise<AttachmentIngestionResult> {
        const correlationId = uuidv4();
        const ingestLogger = serviceLogger.child({ correlationId, fileName: input.fileName });

        try {
            ingestLogger.info('Step 1: Validating file');
            this.validateFile(input);

            let caseId = input.caseId;
            if (!caseId && input.conversationId) {
                const conversation = await conversationRepository.findById(input.conversationId);
                caseId = conversation?.caseId || undefined;
            }

            const attachmentId = uuidv4();
            const ext = path.extname(input.fileName).toLowerCase() || '.bin';
            const storedFileName = `${attachmentId}${ext}`;
            const storageKey = this.generateStorageKey(caseId, attachmentId, storedFileName);

            ingestLogger.info({ storageKey }, 'Step 2: Uploading to storage');
            const storageResult = await this.storage.upload(storageKey, input.file, {
                contentType: input.mimeType,
                originalName: input.fileName,
                caseId,
                uploadedBy: input.uploadedById,
            });

            ingestLogger.info('Step 3: Creating database record');
            const attachment = await attachmentRepository.create({
                id: attachmentId,
                caseId: caseId || null,
                messageId: input.messageId || null,
                fileName: storedFileName,
                originalName: input.fileName,
                mimeType: input.mimeType,
                sizeBytes: input.sizeBytes,
                storageUrl: storageResult.storageUrl,
                s3Bucket: storageResult.s3Bucket,
                s3Key: storageResult.s3Key,
                sourceChannel: input.channel,
                uploadedByType: input.uploadedByType,
                uploadedBy: input.uploadedById || null,
            });

            ingestLogger.info({ attachmentId: attachment.id }, 'Attachment ingested successfully');

            return {
                success: true,
                attachmentId: attachment.id,
                downloadUrl: `/api/v1/attachments/${attachment.id}/download`,
            };
        } catch (error) {
            if (error instanceof BusinessError) {
                ingestLogger.warn({ error: error.message, code: error.code }, 'Validation failed');
                return {
                    success: false,
                    error: error.message,
                    errorCode: error.code,
                };
            }

            ingestLogger.error({ error }, 'Attachment ingestion failed');
            return {
                success: false,
                error: 'Failed to process attachment',
                errorCode: 'AE-ATT010',
            };
        }
    }

    async ingestBatch(inputs: AttachmentIngestionInput[]): Promise<AttachmentIngestionResult[]> {
        return Promise.all(inputs.map(input => this.ingest(input)));
    }

    async linkToMessage(attachmentId: string, messageId: string): Promise<void> {
        const attachment = await attachmentRepository.findById(attachmentId);
        if (!attachment) {
            throw new BusinessError('Attachment not found', 'AE-ATT004');
        }
        await attachmentRepository.update(attachmentId, { messageId });
    }

    private validateFile(input: AttachmentIngestionInput): void {
        const { maxSizeBytes, allowedMimeTypes, allowedExtensions } = env.attachments;

        if (input.sizeBytes > maxSizeBytes) {
            const maxMB = Math.round(maxSizeBytes / (1024 * 1024));
            throw new BusinessError(
                `File size exceeds maximum allowed (${maxMB}MB)`,
                'AE-ATT001'
            );
        }

        const ext = path.extname(input.fileName).toLowerCase();
        if (!allowedExtensions.includes(ext)) {
            throw new BusinessError(
                `File type not allowed. Allowed types: ${allowedExtensions.join(', ')}`,
                'AE-ATT002'
            );
        }

        if (!allowedMimeTypes.includes(input.mimeType)) {
            throw new BusinessError('Invalid file type', 'AE-ATT003');
        }

        if (input.mimeType === 'application/pdf' && input.file.length >= 4) {
            const pdfMagic = input.file.slice(0, 4).toString();
            if (pdfMagic !== '%PDF') {
                throw new BusinessError('Invalid PDF file', 'AE-ATT003');
            }
        }
    }

    private generateStorageKey(
        caseId: string | undefined,
        attachmentId: string,
        fileName: string
    ): string {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');

        if (caseId) {
            return `attachments/${year}/${month}/${caseId}/${attachmentId}/${fileName}`;
        }

        return `attachments/${year}/${month}/unlinked/${attachmentId}/${fileName}`;
    }
}

export const attachmentIngestionService = new AttachmentIngestionService();
