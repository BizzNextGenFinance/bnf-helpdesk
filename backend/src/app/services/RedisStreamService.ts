import { v4 as uuidv4 } from 'uuid';
import { redis } from '../connections/redis';
import { env } from '../common/config';
import logger from '../common/logger';

const streamLogger = logger.child({ context: 'redis-stream' });

export interface EmbeddingJobPayload {
    jobId: string;
    jobType: 'PROCESS_DOCUMENT';
    documentId: string;
    s3PresignedUrl: string;
    fileType: 'pdf' | 'docx';
    title: string;
    category: string | null;
    tags: string[];
    createdAt: string;
}

export interface StreamInfo {
    length: number;
    groups: Array<{
        name: string;
        consumers: number;
        pending: number;
    }>;
}

export interface IRedisStreamService {
    pushEmbeddingJob(job: Omit<EmbeddingJobPayload, 'jobId' | 'createdAt'>): Promise<string>;
    getStreamInfo(): Promise<StreamInfo>;
    getStreamLength(): Promise<number>;
}

class RedisStreamService implements IRedisStreamService {
    private streamName: string;

    constructor() {
        this.streamName = env.knowledge.streamName;
    }

    async pushEmbeddingJob(job: Omit<EmbeddingJobPayload, 'jobId' | 'createdAt'>): Promise<string> {
        const jobId = uuidv4();
        const payload: EmbeddingJobPayload = {
            ...job,
            jobId,
            createdAt: new Date().toISOString(),
        };

        try {
            const messageId = await redis.xadd(
                this.streamName,
                '*',
                'payload',
                JSON.stringify(payload)
            );

            streamLogger.info(
                { jobId, messageId, documentId: job.documentId, streamName: this.streamName },
                'Pushed embedding job to stream'
            );

            return messageId as string;
        } catch (error) {
            streamLogger.error(
                { error, jobId, documentId: job.documentId },
                'Failed to push embedding job'
            );
            throw error;
        }
    }

    async getStreamInfo(): Promise<StreamInfo> {
        try {
            const length = await redis.xlen(this.streamName);

            let groups: StreamInfo['groups'] = [];
            try {
                const groupsInfo = await redis.xinfo('GROUPS', this.streamName);
                if (Array.isArray(groupsInfo)) {
                    groups = groupsInfo.map((group: (string | number)[]) => {
                        const groupObj: Record<string, string | number> = {};
                        for (let i = 0; i < group.length; i += 2) {
                            groupObj[group[i] as string] = group[i + 1];
                        }
                        return {
                            name: groupObj.name as string,
                            consumers: groupObj.consumers as number,
                            pending: groupObj.pending as number,
                        };
                    });
                }
            } catch (error) {
                // Stream may not have any consumer groups yet
                streamLogger.debug({ error }, 'No consumer groups found');
            }

            return { length, groups };
        } catch (error) {
            streamLogger.error({ error }, 'Failed to get stream info');
            throw error;
        }
    }

    async getStreamLength(): Promise<number> {
        try {
            return await redis.xlen(this.streamName);
        } catch (error) {
            streamLogger.error({ error }, 'Failed to get stream length');
            return 0;
        }
    }
}

export const redisStreamService = new RedisStreamService();
