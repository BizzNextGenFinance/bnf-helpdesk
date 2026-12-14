import { Request, Response, NextFunction } from 'express';
import { knowledgeService, UploadedFile } from '../../services/KnowledgeService';
import { DocumentCategory, DocumentStatus, DocumentFileType } from '../../models/Document';
import { BadRequest } from '../../common/error';
import { s3Service } from '../../services/S3Service';

class KnowledgeController {
    async upload(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            if (!req.file) {
                throw new BadRequest('No file uploaded', 'AE-KB001');
            }

            const uploadedFile: UploadedFile = {
                buffer: req.file.buffer,
                originalname: req.file.originalname,
                mimetype: req.file.mimetype,
                size: req.file.size,
            };

            const { title, category, tags } = req.body;

            const document = await knowledgeService.uploadDocument(
                uploadedFile,
                {
                    title,
                    category: category as DocumentCategory | undefined,
                    tags: tags ? (Array.isArray(tags) ? tags : [tags]) : undefined,
                },
                req.user!.id
            );

            res.status(201).json({
                success: true,
                data: document,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async list(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { status, category, page = '1', limit = '20' } = req.query;

            const result = await knowledgeService.listDocuments(
                {
                    status: status as DocumentStatus | undefined,
                    category: category as DocumentCategory | undefined,
                },
                {
                    page: parseInt(page as string, 10),
                    pageSize: parseInt(limit as string, 10),
                    sortBy: 'createdAt',
                    sortOrder: 'desc',
                }
            );

            res.status(200).json({
                success: true,
                data: result.data,
                pagination: result.pagination,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;

            const document = await knowledgeService.getDocument(id);

            res.status(200).json({
                success: true,
                data: document,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;

            await knowledgeService.deleteDocument(id);

            res.status(200).json({
                success: true,
                message: 'Document deleted successfully',
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async retry(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;

            const document = await knowledgeService.retryDocument(id);

            res.status(200).json({
                success: true,
                data: document,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async getStats(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const stats = await knowledgeService.getDocumentStats();

            res.status(200).json({
                success: true,
                data: stats,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async download(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;

            const document = await knowledgeService.getDocument(id);

            // Generate presigned URL valid for 15 minutes
            const presignedUrl = await s3Service.getPresignedUrl(document.s3Key, 900);

            res.status(200).json({
                success: true,
                data: {
                    url: presignedUrl,
                    filename: document.originalFilename,
                    contentType:
                        document.fileType === DocumentFileType.PDF
                            ? 'application/pdf'
                            : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                    expiresIn: 900,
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

export const knowledgeController = new KnowledgeController();
