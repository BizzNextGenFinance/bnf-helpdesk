import { Request, Response, NextFunction } from 'express';
import { attachmentService, UploadedFile } from '../../services/AttachmentService';
import { safeContentDispositionFilename } from '../../common/utils/fileUtils';

interface MulterRequest extends Request {
    file?: Express.Multer.File;
}

class AttachmentController {
    async uploadAttachment(req: MulterRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id: caseId } = req.params;
            const uploadedBy = req.user!.id;

            if (!req.file) {
                res.status(400).json({
                    success: false,
                    error: {
                        code: 'AE-ATT006',
                        message: 'No file uploaded',
                    },
                });
                return;
            }

            const file: UploadedFile = {
                originalname: req.file.originalname,
                mimetype: req.file.mimetype,
                size: req.file.size,
                buffer: req.file.buffer,
            };

            const attachment = await attachmentService.uploadToCaseAsync(caseId, file, uploadedBy);

            res.status(201).json({
                success: true,
                data: attachment,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async listAttachments(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id: caseId } = req.params;

            const attachments = await attachmentService.listByCaseAsync(caseId);

            res.status(200).json({
                success: true,
                data: attachments,
                meta: {
                    timestamp: new Date().toISOString(),
                    count: attachments.length,
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async downloadAttachment(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id: attachmentId } = req.params;

            const { filePath, originalName, mimeType } = await attachmentService.getFilePathAsync(attachmentId);

            const isImage = mimeType.startsWith('image/');
            res.setHeader('Content-Type', mimeType);
            res.setHeader(
                'Content-Disposition',
                isImage
                    ? 'inline'
                    : `attachment; ${safeContentDispositionFilename(originalName)}`
            );
            res.sendFile(filePath);
        } catch (error) {
            next(error);
        }
    }

    async deleteAttachment(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id: attachmentId } = req.params;

            await attachmentService.deleteAsync(attachmentId);

            res.status(200).json({
                success: true,
                data: {
                    message: 'Attachment deleted successfully',
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }
}

export const attachmentController = new AttachmentController();
