import { env } from '../../common/config';
import { IStorageService } from './IStorageService';
import { S3StorageService } from './S3StorageService';
import { LocalStorageService } from './LocalStorageService';
import logger from '../../common/logger';

export * from './IStorageService';
export { S3StorageService } from './S3StorageService';
export { LocalStorageService } from './LocalStorageService';

const storageLogger = logger.child({ context: 'storage-factory' });

function createStorageService(): IStorageService {
    const storageType = env.attachments?.storage?.type || 'local';

    if (storageType === 's3') {
        const bucket = env.attachments?.storage?.s3?.bucket;
        if (!bucket) {
            storageLogger.warn('S3 bucket not configured, falling back to local storage');
            return new LocalStorageService(env.attachments?.storage?.local?.path || './uploads');
        }
        storageLogger.info({ bucket }, 'Using S3 storage');
        return new S3StorageService(bucket);
    }

    const localPath = env.attachments?.storage?.local?.path || './uploads';
    storageLogger.info({ path: localPath }, 'Using local storage');
    return new LocalStorageService(localPath);
}

export const storageService = createStorageService();
