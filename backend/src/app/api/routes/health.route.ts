import { Router, Request, Response, NextFunction } from 'express';
import { sequelize } from '../../connections/database';
import { redis } from '../../connections/redis';
import { env } from '../../common/config';

const router = Router();

interface ServiceHealth {
    status: 'up' | 'down';
    latency?: number;
    error?: string;
}

const checkDatabase = async (): Promise<ServiceHealth> => {
    const start = Date.now();
    try {
        await sequelize.authenticate();
        return { status: 'up', latency: Date.now() - start };
    } catch (error) {
        return { status: 'down', error: (error as Error).message };
    }
};

const checkRedis = async (): Promise<ServiceHealth> => {
    const start = Date.now();
    try {
        await redis.ping();
        return { status: 'up', latency: Date.now() - start };
    } catch (error) {
        return { status: 'down', error: (error as Error).message };
    }
};

router.get('/health', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const [database, redisStatus] = await Promise.all([checkDatabase(), checkRedis()]);

        const allUp = database.status === 'up' && redisStatus.status === 'up';
        const allDown = database.status === 'down' && redisStatus.status === 'down';

        const status = {
            status: allUp ? 'healthy' : allDown ? 'unhealthy' : 'degraded',
            timestamp: new Date().toISOString(),
            version: process.env.npm_package_version || '1.0.0',
            environment: env.nodeEnv,
            uptime: process.uptime(),
            services: { database, redis: redisStatus },
        };

        const httpStatus = status.status === 'unhealthy' ? 503 : 200;
        res.status(httpStatus).json({ success: true, data: status });
    } catch (err) {
        next(err);
    }
});

router.get('/live', (req: Request, res: Response) => {
    res.json({ success: true, data: { status: 'alive', timestamp: new Date().toISOString() } });
});

router.get('/ready', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const database = await checkDatabase();
        const redisStatus = await checkRedis();

        if (database.status === 'up' && redisStatus.status === 'up') {
            res.json({
                success: true,
                data: { status: 'ready', timestamp: new Date().toISOString() },
            });
        } else {
            res.status(503).json({
                success: false,
                error: 'Service not ready',
                code: 'AE-503',
            });
        }
    } catch (err) {
        next(err);
    }
});

export default router;
