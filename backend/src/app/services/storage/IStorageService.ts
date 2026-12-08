export interface StorageMetadata {
    contentType: string;
    originalName: string;
    caseId?: string;
    uploadedBy?: string;
}

export interface StorageUploadResult {
    storageUrl: string;
    s3Bucket: string | null;
    s3Key: string | null;
}

export interface PreSignedUrlResult {
    url: string;
    expiresAt: Date;
}

export interface IStorageService {
    upload(key: string, buffer: Buffer, metadata: StorageMetadata): Promise<StorageUploadResult>;
    download(key: string): Promise<Buffer>;
    getSignedUrl(key: string, expiresIn?: number): Promise<PreSignedUrlResult>;
    delete(key: string): Promise<void>;
    exists(key: string): Promise<boolean>;
}
