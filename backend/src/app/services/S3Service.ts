import {
    S3Client,
    PutObjectCommand,
    GetObjectCommand,
    DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from '../common/config';
import logger from '../common/logger';

const s3Logger = logger.child({ context: 's3' });

export interface UploadResult {
    key: string;
    url: string;
}

export interface IS3Service {
    uploadFile(fileBuffer: Buffer, key: string, contentType: string): Promise<UploadResult>;
    getPresignedUrl(key: string, expiresIn?: number): Promise<string>;
    deleteFile(key: string): Promise<void>;
}

class S3Service implements IS3Service {
    private client: S3Client;
    private bucket: string;
    private endpoint: string | undefined;

    constructor() {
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
            // LocalStack/MinIO support
            ...(this.endpoint && {
                endpoint: this.endpoint,
                forcePathStyle: true,
            }),
        });
        this.bucket = env.knowledge.s3Bucket;

        if (this.endpoint) {
            s3Logger.info(
                { endpoint: this.endpoint },
                'Using custom S3 endpoint (LocalStack/MinIO)'
            );
        }
    }

    async uploadFile(fileBuffer: Buffer, key: string, contentType: string): Promise<UploadResult> {
        const command = new PutObjectCommand({
            Bucket: this.bucket,
            Key: key,
            Body: fileBuffer,
            ContentType: contentType,
        });

        try {
            const response = await this.client.send(command);

            // Verify upload succeeded - S3 returns ETag on successful upload
            if (!response.ETag) {
                throw new Error('S3 upload failed: No ETag returned');
            }

            const url = this.endpoint
                ? `${this.endpoint}/${this.bucket}/${key}`
                : `https://${this.bucket}.s3.${env.aws.region}.amazonaws.com/${key}`;

            s3Logger.info({ key, bucket: this.bucket, eTag: response.ETag }, 'File uploaded to S3');

            return { key, url };
        } catch (error) {
            s3Logger.error({ error, key, bucket: this.bucket }, 'S3 upload failed');
            throw error;
        }
    }

    async getPresignedUrl(key: string, expiresIn: number = 900): Promise<string> {
        const command = new GetObjectCommand({
            Bucket: this.bucket,
            Key: key,
        });

        try {
            const url = await getSignedUrl(this.client, command, { expiresIn });

            s3Logger.debug({ key, expiresIn }, 'Generated pre-signed URL');

            return url;
        } catch (error) {
            s3Logger.error({ error, key }, 'Failed to generate pre-signed URL');
            throw error;
        }
    }

    async deleteFile(key: string): Promise<void> {
        const command = new DeleteObjectCommand({
            Bucket: this.bucket,
            Key: key,
        });

        try {
            const response = await this.client.send(command);

            s3Logger.info(
                { key, bucket: this.bucket, deleteMarker: response.DeleteMarker },
                'File deleted from S3'
            );
        } catch (error) {
            s3Logger.error({ error, key }, 'S3 delete failed');
            throw error;
        }
    }
}

export const s3Service = new S3Service();
