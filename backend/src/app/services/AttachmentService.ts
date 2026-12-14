import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { Attachment, User } from '../models';
import { UploaderType, AttachmentSourceChannel } from '../models/enums';
import { attachmentRepository, caseRepository } from '../repositories';
import { NotFound } from '../common/error';
import { UPLOAD_DIR, UploadedFile, validateUploadedFile } from '../common/utils/fileUtils';
import logger from '../common/logger';

export type { UploadedFile };

if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

export interface AttachmentResponse {
    id: string;
    fileName: string;
    originalName: string;
    mimeType: string;
    sizeBytes: number;
    downloadUrl: string;
    uploadedBy: { id: string; name: string } | null;
    createdAt: Date;
}

class AttachmentService {
    async uploadToCaseAsync(
        caseId: string,
        file: UploadedFile,
        uploadedBy: string
    ): Promise<AttachmentResponse> {
        const caseData = await caseRepository.findById(caseId);
        if (!caseData) {
            throw new NotFound('Case not found', 'AE-CASE001');
        }

        validateUploadedFile(file);

        const ext = path.extname(file.originalname).toLowerCase();
        const fileName = `${uuidv4()}${ext}`;
        const filePath = path.join(UPLOAD_DIR, fileName);

        // Create DB record first — if it fails, no file is left on disk
        const attachment = await attachmentRepository.create({
            caseId,
            fileName,
            originalName: file.originalname,
            mimeType: file.mimetype,
            sizeBytes: file.size,
            storageUrl: filePath,
            uploadedBy,
            sourceChannel: AttachmentSourceChannel.EMPLOYEE_PORTAL,
            uploadedByType: UploaderType.AGENT,
        });

        // Write file to disk only after DB record succeeds
        fs.writeFileSync(filePath, file.buffer);

        const user = await User.findByPk(uploadedBy, {
            attributes: ['id', 'firstName', 'lastName'],
        });

        logger.info(
            { attachmentId: attachment.id, caseId, fileName: file.originalname },
            'File uploaded'
        );

        return {
            id: attachment.id,
            fileName: attachment.fileName,
            originalName: attachment.originalName,
            mimeType: attachment.mimeType,
            sizeBytes: attachment.sizeBytes,
            downloadUrl: `/api/v1/attachments/${attachment.id}/download`,
            uploadedBy: user
                ? { id: user.id, name: `${user.firstName} ${user.lastName}`.trim() }
                : null,
            createdAt: attachment.createdAt,
        };
    }

    async listByCaseAsync(caseId: string): Promise<AttachmentResponse[]> {
        const caseData = await caseRepository.findById(caseId);
        if (!caseData) {
            throw new NotFound('Case not found', 'AE-CASE001');
        }

        const attachments = await attachmentRepository.findByCase(caseId);

        return attachments.map((att) => {
            const uploader = (att as unknown as { uploader?: User }).uploader;
            return {
                id: att.id,
                fileName: att.fileName,
                originalName: att.originalName,
                mimeType: att.mimeType,
                sizeBytes: att.sizeBytes,
                downloadUrl: `/api/v1/attachments/${att.id}/download`,
                uploadedBy: uploader
                    ? { id: uploader.id, name: `${uploader.firstName} ${uploader.lastName}`.trim() }
                    : null,
                createdAt: att.createdAt,
            };
        });
    }

    async getFilePathAsync(
        attachmentId: string
    ): Promise<{ filePath: string; originalName: string; mimeType: string }> {
        const attachment = await attachmentRepository.findById(attachmentId);
        if (!attachment) {
            throw new NotFound('Attachment not found', 'AE-ATT004');
        }

        // Convert relative path to absolute path for res.sendFile()
        const filePath = path.resolve(attachment.storageUrl);
        if (!fs.existsSync(filePath)) {
            throw new NotFound('File not found on disk', 'AE-ATT005');
        }

        return {
            filePath,
            originalName: attachment.originalName,
            mimeType: attachment.mimeType,
        };
    }

    async deleteAsync(attachmentId: string): Promise<void> {
        const attachment = await attachmentRepository.findById(attachmentId);
        if (!attachment) {
            throw new NotFound('Attachment not found', 'AE-ATT004');
        }

        const filePath = attachment.storageUrl;

        // Delete DB record first — if disk delete fails, record is gone so no dangling pointer
        await attachmentRepository.delete(attachmentId);

        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }

        logger.info({ attachmentId }, 'Attachment deleted');
    }
}

export const attachmentService = new AttachmentService();
