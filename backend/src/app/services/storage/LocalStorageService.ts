import fs from 'fs';
import path from 'path';
import {
    IStorageService,
    StorageMetadata,
    StorageUploadResult,
    PreSignedUrlResult,
} from './IStorageService';
import logger from '../../common/logger';

const storageLogger = logger.child({ context: 'local-storage' });

export class LocalStorageService implements IStorageService {
    private basePath: string;

    constructor(basePath: string) {
        this.basePath = basePath;

        if (!fs.existsSync(this.basePath)) {
            fs.mkdirSync(this.basePath, { recursive: true });
            storageLogger.info({ basePath }, 'Created local storage directory');
        }
    }

    async upload(
        key: string,
        buffer: Buffer,
        metadata: StorageMetadata
    ): Promise<StorageUploadResult> {
        const filePath = path.join(this.basePath, key);
        const dir = path.dirname(filePath);

        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }

        fs.writeFileSync(filePath, buffer);

        const metadataPath = `${filePath}.meta.json`;
        fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2));

        storageLogger.info({ path: filePath, size: buffer.length }, 'File saved to local storage');

        return {
            storageUrl: filePath,
            s3Bucket: null,
            s3Key: null,
        };
    }

    async download(key: string): Promise<Buffer> {
        const filePath = path.join(this.basePath, key);

        if (!fs.existsSync(filePath)) {
            throw new Error(`File not found: ${key}`);
        }

        return fs.readFileSync(filePath);
    }

    async getSignedUrl(key: string, expiresIn = 900): Promise<PreSignedUrlResult> {
        const url = `/api/v1/attachments/download-local/${encodeURIComponent(key)}`;
        const expiresAt = new Date(Date.now() + expiresIn * 1000);

        return { url, expiresAt };
    }

    async delete(key: string): Promise<void> {
        const filePath = path.join(this.basePath, key);
        const metadataPath = `${filePath}.meta.json`;

        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
        if (fs.existsSync(metadataPath)) {
            fs.unlinkSync(metadataPath);
        }

        storageLogger.info({ path: filePath }, 'File deleted from local storage');
    }

    async exists(key: string): Promise<boolean> {
        const filePath = path.join(this.basePath, key);
        return fs.existsSync(filePath);
    }

    getFullPath(key: string): string {
        return path.join(this.basePath, key);
    }
}
