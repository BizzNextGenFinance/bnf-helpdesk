import { z } from 'zod';
import { DocumentStatus, DocumentCategory } from '../../models/Document';

export const uploadDocumentSchema = z.object({
    body: z.object({
        title: z
            .string({ required_error: 'Title is required' })
            .min(3, 'Title must be at least 3 characters')
            .max(255, 'Title must be less than 255 characters')
            .trim(),
        category: z
            .nativeEnum(DocumentCategory)
            .optional(),
        tags: z
            .union([
                z.array(z.string().trim()).max(10, 'Maximum 10 tags allowed'),
                z.string().trim(),
            ])
            .optional()
            .transform((val) => {
                if (!val) return undefined;
                return Array.isArray(val) ? val : [val];
            }),
    }),
});

export const listDocumentsSchema = z.object({
    query: z.object({
        status: z
            .string()
            .optional()
            .transform((val) => (val && val.trim() !== '' ? val : undefined))
            .pipe(z.nativeEnum(DocumentStatus).optional()),
        category: z
            .string()
            .optional()
            .transform((val) => (val && val.trim() !== '' ? val : undefined))
            .pipe(z.nativeEnum(DocumentCategory).optional()),
        page: z
            .string()
            .optional()
            .transform((val) => (val ? parseInt(val, 10) : 1))
            .pipe(z.number().min(1, 'Page must be at least 1')),
        limit: z
            .string()
            .optional()
            .transform((val) => (val ? parseInt(val, 10) : 20))
            .pipe(z.number().min(1).max(100, 'Limit must be between 1 and 100')),
    }),
});

export const documentIdParamSchema = z.object({
    params: z.object({
        id: z.string().uuid('Invalid document ID'),
    }),
});

export const KNOWLEDGE_UPLOAD_CONFIG = {
    maxSize: 10 * 1024 * 1024, // 10MB
    allowedMimeTypes: [
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ],
};
