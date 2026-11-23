import { ERROR_CODES } from './codes';

interface ErrorDetail {
    field: string;
    message: string;
    code: string;
}

const DEFAULT_ERROR = {
    code: 'AE-500',
    message: 'Oops, something went wrong on our end!',
    statusCode: 500,
};

export class AppError extends Error {
    readonly code: string;
    readonly statusCode: number;
    readonly errors: ErrorDetail[];
    readonly isOperational: boolean;

    constructor(
        message: string = DEFAULT_ERROR.message,
        code: string = DEFAULT_ERROR.code,
        statusCode: number = DEFAULT_ERROR.statusCode,
        errors: ErrorDetail[] = []
    ) {
        super(ERROR_CODES[code] || message);
        this.name = this.constructor.name;
        this.message = message;
        this.code = code;
        this.statusCode = statusCode;
        this.errors = errors;
        this.isOperational = true;
        Error.captureStackTrace(this, this.constructor);
    }
}

const createErrorClass = (defaultCode: string, defaultStatus: number) => {
    return class CustomAppError extends AppError {
        constructor(message?: string, code?: string, errors?: ErrorDetail[]) {
            super(message, code || defaultCode, defaultStatus, errors);
        }
    };
};

export const BadRequest = createErrorClass('AE-400', 400);
export const Unauthorized = createErrorClass('AE-401', 401);
export const Forbidden = createErrorClass('AE-403', 403);
export const NotFound = createErrorClass('AE-404', 404);
export const Conflict = createErrorClass('AE-409', 409);
export const UnprocessableEntity = createErrorClass('AE-422', 422);
export const TooManyRequests = createErrorClass('AE-429', 429);
export const InternalServerError = createErrorClass('AE-500', 500);
export const BadGateway = createErrorClass('AE-502', 502);
export const ServiceUnavailable = createErrorClass('AE-503', 503);

export class ValidationError extends AppError {
    constructor(message?: string, errors: ErrorDetail[] = []) {
        super(message || 'Validation error', 'AE-400', 400, errors);
    }
}

export class BusinessError extends AppError {
    constructor(message: string, code: string = 'AE-422') {
        super(message, code, 422);
    }
}
