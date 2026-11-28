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

// All routes require authentication and admin role
router.use(requireAuth);
router.use(requireRole(UserRole.ADMIN));

// POST /api/v1/knowledge/documents - Upload document
router.post(
    '/documents',
    upload.single('file'),
    validate(uploadDocumentSchema),
    knowledgeController.upload
);

// GET /api/v1/knowledge/documents - List documents
router.get(
    '/documents',
    validate(listDocumentsSchema),
    knowledgeController.list
);

// GET /api/v1/knowledge/documents/stats - Get document stats
router.get('/documents/stats', knowledgeController.getStats);

// GET /api/v1/knowledge/documents/:id - Get document by ID
router.get(
    '/documents/:id',
    validate(documentIdParamSchema),
    knowledgeController.getById
);

// DELETE /api/v1/knowledge/documents/:id - Delete document
router.delete(
    '/documents/:id',
    validate(documentIdParamSchema),
    knowledgeController.delete
);

// POST /api/v1/knowledge/documents/:id/retry - Retry failed document
router.post(
    '/documents/:id/retry',
    validate(documentIdParamSchema),
    knowledgeController.retry
);

export default router;
