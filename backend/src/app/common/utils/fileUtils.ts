import path from 'path';
import { BusinessError } from '../error';

export const UPLOAD_DIR = path.join(process.cwd(), 'uploads');
export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_MIME_TYPES = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg',
    'image/png',
];

export const ALLOWED_EXTENSIONS = ['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png'];

export interface UploadedFile {
    originalname: string;
    mimetype: string;
    size: number;
    buffer: Buffer;
}

export function validateUploadedFile(file: UploadedFile): void {
    if (file.size > MAX_FILE_SIZE) {
        throw new BusinessError(
            `File size exceeds maximum allowed (${MAX_FILE_SIZE / 1024 / 1024}MB)`,
            'AE-ATT001'
        );
    }

    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
        throw new BusinessError(
            `File type not allowed. Allowed types: ${ALLOWED_EXTENSIONS.join(', ')}`,
            'AE-ATT002'
        );
    }

    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
        throw new BusinessError('File MIME type not allowed', 'AE-ATT003');
    }
}

export function safeContentDispositionFilename(originalName: string): string {
    const encoded = encodeURIComponent(originalName);
    return `filename*=UTF-8''${encoded}`;
}
