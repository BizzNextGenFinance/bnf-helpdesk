import { Request, Response, NextFunction } from 'express';
import logger from '../../common/logger';
import { AppError } from '../../common/error';

export const errorHandler = (
    err: Error,
    req: Request,
    res: Response,
    _next: NextFunction
): void => {
    if (err instanceof AppError) {
        if (err.statusCode >= 500) logger.error(err);
        res.status(err.statusCode).json({
            success: false,
            error: err.message,
            code: err.code,
            errors: err.errors?.length ? err.errors : undefined,
        });
        return;
    }

    logger.error(err);
    const statusCode = (err as { statusCode?: number }).statusCode || 500;
    res.status(statusCode).json({
        success: false,
        error: err.message || 'An unexpected error occurred',
        code: 'AE-500',
    });
};

export const notFoundHandler = (req: Request, res: Response): void => {
    res.status(404).json({
        success: false,
        error: 'Requested resource not found',
        code: 'AE-404',
    });
};
