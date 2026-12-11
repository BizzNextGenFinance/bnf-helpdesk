import { Router } from 'express';
import multer, { FileFilterCallback } from 'multer';
import { Request } from 'express';
import { knowledgeController } from '../controllers/KnowledgeController';
import { requireAuth, requireRole } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import {
    uploadDocumentSchema,
    listDocumentsSchema,
    documentIdParamSchema,
    KNOWLEDGE_UPLOAD_CONFIG,
} from '../validators/knowledgeValidators';
import { UserRole } from '../../models/enums';

const router = Router();

// Configure multer for document upload
const storage = multer.memoryStorage();

const fileFilter = (
    _req: Request,
    file: Express.Multer.File,
    cb: FileFilterCallback
): void => {
    if (KNOWLEDGE_UPLOAD_CONFIG.allowedMimeTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', file.fieldname));
    }
};

const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: KNOWLEDGE_UPLOAD_CONFIG.maxSize,
    },
});

// All routes require authentication
router.use(requireAuth);

// ============================================
// READ-ONLY ROUTES (All staff can access)
// ============================================

// GET /api/v1/knowledge/documents - List documents
router.get(
    '/documents',
    requireRole(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.GRO, UserRole.AGENT),
    validate(listDocumentsSchema),
    knowledgeController.list
);

// GET /api/v1/knowledge/documents/stats - Get document stats
router.get(
    '/documents/stats',
    requireRole(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.GRO, UserRole.AGENT),
    knowledgeController.getStats
);

// GET /api/v1/knowledge/documents/:id - Get document by ID
router.get(
    '/documents/:id',
    requireRole(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.GRO, UserRole.AGENT),
    validate(documentIdParamSchema),
    knowledgeController.getById
);

// GET /api/v1/knowledge/documents/:id/download - Get presigned URL to download document
router.get(
    '/documents/:id/download',
    requireRole(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.GRO, UserRole.AGENT),
    validate(documentIdParamSchema),
    knowledgeController.download
);

// ============================================
// ADMIN-ONLY ROUTES (Upload, Delete, Retry)
// ============================================

// POST /api/v1/knowledge/documents - Upload document
router.post(
    '/documents',
    requireRole(UserRole.ADMIN),
    upload.single('file'),
    validate(uploadDocumentSchema),
    knowledgeController.upload
);

// DELETE /api/v1/knowledge/documents/:id - Delete document
router.delete(
    '/documents/:id',
    requireRole(UserRole.ADMIN),
    validate(documentIdParamSchema),
    knowledgeController.delete
);

// POST /api/v1/knowledge/documents/:id/retry - Retry failed document
router.post(
    '/documents/:id/retry',
    requireRole(UserRole.ADMIN),
    validate(documentIdParamSchema),
    knowledgeController.retry
);

export default router;
