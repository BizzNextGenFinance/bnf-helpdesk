import {
    S3Client,
    PutObjectCommand,
    GetObjectCommand,
    DeleteObjectCommand,
    HeadObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import {
    IStorageService,
    StorageMetadata,
    StorageUploadResult,
    PreSignedUrlResult,
} from './IStorageService';
import { env } from '../../common/config';
import logger from '../../common/logger';

const storageLogger = logger.child({ context: 's3-storage' });

export class S3StorageService implements IStorageService {
    private client: S3Client;
    private bucket: string;
    private endpoint: string | undefined;

    constructor(bucket: string) {
        this.bucket = bucket;
        this.endpoint = env.aws.s3Endpoint;

        this.client = new S3Client({
            region: env.aws.region,
            credentials:
                env.aws.accessKeyId && env.aws.secretAccessKey
                    ? {
                          accessKeyId: env.aws.accessKeyId,
                          secretAccessKey: env.aws.secretAccessKey,
                          ...(env.aws.sessionToken && { sessionToken: env.aws.sessionToken }),
                      }
                    : undefined,
            ...(this.endpoint && {
                endpoint: this.endpoint,
                forcePathStyle: true,
            }),
        });

        if (this.endpoint) {
            storageLogger.info(
                { endpoint: this.endpoint, bucket },
                'Using custom S3 endpoint (LocalStack/MinIO)'
            );
        }
    }

    async upload(
        key: string,
        buffer: Buffer,
        metadata: StorageMetadata
    ): Promise<StorageUploadResult> {
        const command = new PutObjectCommand({
            Bucket: this.bucket,
            Key: key,
            Body: buffer,
            ContentType: metadata.contentType,
            Metadata: {
                'original-name': encodeURIComponent(metadata.originalName),
                ...(metadata.caseId && { 'case-id': metadata.caseId }),
                ...(metadata.uploadedBy && { 'uploaded-by': metadata.uploadedBy }),
            },
        });

        const response = await this.client.send(command);

        if (!response.ETag) {
            throw new Error('S3 upload failed: No ETag returned');
        }

        const url = this.endpoint
            ? `${this.endpoint}/${this.bucket}/${key}`
            : `https://${this.bucket}.s3.${env.aws.region}.amazonaws.com/${key}`;

        storageLogger.info(
            { key, bucket: this.bucket, eTag: response.ETag, size: buffer.length },
            'File uploaded to S3'
        );

        return {
            storageUrl: url,
            s3Bucket: this.bucket,
            s3Key: key,
        };
    }

    async download(key: string): Promise<Buffer> {
        const command = new GetObjectCommand({
            Bucket: this.bucket,
            Key: key,
        });

        const response = await this.client.send(command);
        const stream = response.Body as NodeJS.ReadableStream;

        const chunks: Buffer[] = [];
        for await (const chunk of stream) {
            chunks.push(Buffer.from(chunk));
        }

        return Buffer.concat(chunks);
    }

    async getSignedUrl(key: string, expiresIn = 900): Promise<PreSignedUrlResult> {
        const command = new GetObjectCommand({
            Bucket: this.bucket,
            Key: key,
        });

        const url = await getSignedUrl(this.client, command, { expiresIn });
        const expiresAt = new Date(Date.now() + expiresIn * 1000);

        storageLogger.debug({ key, expiresIn }, 'Generated pre-signed URL');

        return { url, expiresAt };
    }

    async delete(key: string): Promise<void> {
        const command = new DeleteObjectCommand({
            Bucket: this.bucket,
            Key: key,
        });

        await this.client.send(command);
        storageLogger.info({ key, bucket: this.bucket }, 'File deleted from S3');
    }

    async exists(key: string): Promise<boolean> {
        try {
            const command = new HeadObjectCommand({
                Bucket: this.bucket,
                Key: key,
            });
            await this.client.send(command);
            return true;
        } catch {
            return false;
        }
    }
}
