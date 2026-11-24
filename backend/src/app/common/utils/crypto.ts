import crypto from 'crypto';

/**
 * Generates a SHA-256 hash of the given value.
 */
export function hashSha256(value: string): string {
    return crypto.createHash('sha256').update(value).digest('hex');
}

/**
 * Generates a cryptographically secure random hex string.
 */
export function generateSecureToken(bytes: number = 32): string {
    return crypto.randomBytes(bytes).toString('hex');
}
