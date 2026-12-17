import { randomInt } from 'crypto';
import logger from '../common/logger';
import { redis } from '../connections/redis';
import { env } from '../common/config';
import { getSmsProvider, getFallbackSmsProvider, sendSmsWithFallback } from '../providers/sms';

interface OtpEntry {
    otp: string;
    name: string;
    attempts: number;
    createdAt: string;
}

const otpLogger = logger.child({ context: 'otp-service' });

class OtpService {
    private readonly OTP_TTL_SECONDS = 5 * 60; // 5 minutes
    private readonly MAX_ATTEMPTS = 3;
    // Rate limit: 3 OTP requests per mobile per 10 minutes
    private readonly MOBILE_RATE_LIMIT = 3;
    // Rate limit: 10 OTP requests per IP per 10 minutes
    private readonly IP_RATE_LIMIT = 10;
    private readonly RATE_WINDOW_SECONDS = 10 * 60; // 10 minutes

    generateOtp(): string {
        // cryptographically secure 6-digit OTP (100000–999999)
        return randomInt(100000, 1000000).toString();
    }

    private otpKey(mobile: string): string {
        return `otp:${mobile}`;
    }

    private rateLimitKey(type: 'mobile' | 'ip', value: string): string {
        return `otp:rl:${type}:${value}`;
    }

    async checkRateLimit(
        mobile: string,
        ip: string
    ): Promise<{ allowed: boolean; reason?: string }> {
        const mobileKey = this.rateLimitKey('mobile', mobile);
        const ipKey = this.rateLimitKey('ip', ip);

        const [mobileCount, ipCount] = await Promise.all([
            redis.incr(mobileKey),
            redis.incr(ipKey),
        ]);

        // Set expiry only on first request (INCR returns 1)
        if (mobileCount === 1) await redis.expire(mobileKey, this.RATE_WINDOW_SECONDS);
        if (ipCount === 1) await redis.expire(ipKey, this.RATE_WINDOW_SECONDS);

        if (mobileCount > this.MOBILE_RATE_LIMIT) {
            return {
                allowed: false,
                reason: 'Too many OTP requests for this mobile. Please wait 10 minutes.',
            };
        }
        if (ipCount > this.IP_RATE_LIMIT) {
            return {
                allowed: false,
                reason: 'Too many OTP requests from this IP. Please wait 10 minutes.',
            };
        }

        return { allowed: true };
    }

    async requestOtp(mobile: string, name: string): Promise<{ success: boolean; error?: string }> {
        const otp = this.generateOtp();
        const entry: OtpEntry = {
            otp,
            name,
            attempts: 0,
            createdAt: new Date().toISOString(),
        };

        await redis.setex(this.otpKey(mobile), this.OTP_TTL_SECONDS, JSON.stringify(entry));

        // Send OTP via SMS
        if (env.notification.sms.enabled && !env.notification.smsUseMock) {
            try {
                const smsProvider = getSmsProvider();
                const fallbackProvider = getFallbackSmsProvider();
                // Message must match DLT template exactly (including line breaks)
                const message = `Dear ${name},\n${otp} is your Business NextGen Finance (BNF) OTP for mobile number verification.\nPlease do not share it with anyone.`;

                otpLogger.info(
                    {
                        mobile: this.maskMobile(mobile),
                        primaryProvider: smsProvider.name,
                        fallbackProvider: fallbackProvider?.name || 'none',
                    },
                    'Sending OTP via SMS'
                );

                const result = await sendSmsWithFallback(smsProvider, fallbackProvider, {
                    to: mobile,
                    message,
                });

                if (!result.success) {
                    otpLogger.error(
                        {
                            mobile: this.maskMobile(mobile),
                            error: result.error,
                            errorCode: result.errorCode,
                        },
                        'Failed to send OTP SMS (all providers failed)'
                    );
                    return { success: false, error: 'Failed to send OTP. Please try again.' };
                }

                otpLogger.info(
                    {
                        mobile: this.maskMobile(mobile),
                        messageId: result.messageId,
                        externalId: result.externalId,
                    },
                    'OTP SMS sent successfully'
                );
                return { success: true };
            } catch (error) {
                otpLogger.error(
                    { error, mobile: this.maskMobile(mobile) },
                    'Error sending OTP SMS'
                );
                return { success: false, error: 'Failed to send OTP. Please try again.' };
            }
        } else {
            // Development mode: log to console
            otpLogger.info(`\n========================================`);
            otpLogger.info(`  OTP for ${name} (${mobile}): ${otp}`);
            otpLogger.info(`========================================\n`);
            console.log(`\n[DEV MODE OTP] Mobile: ${mobile} | OTP: ${otp}\n`);
            return { success: true };
        }
    }

    private maskMobile(mobile: string): string {
        if (mobile.length < 4) return '****';
        return mobile.substring(0, 2) + '****' + mobile.substring(mobile.length - 2);
    }

    async verifyOtp(
        mobile: string,
        otp: string
    ): Promise<{ valid: boolean; name?: string; reason?: string }> {
        const key = this.otpKey(mobile);
        const raw = await redis.get(key);

        if (!raw) {
            return { valid: false, reason: 'OTP not requested or expired' };
        }

        const entry: OtpEntry = JSON.parse(raw);
        entry.attempts += 1;

        if (entry.attempts > this.MAX_ATTEMPTS) {
            await redis.del(key);
            return { valid: false, reason: 'Too many attempts. Please request a new OTP.' };
        }

        if (entry.otp !== otp) {
            // Persist incremented attempt count back to Redis (preserve remaining TTL)
            const ttl = await redis.ttl(key);
            if (ttl > 0) {
                await redis.setex(key, ttl, JSON.stringify(entry));
            }
            return { valid: false, reason: 'Invalid OTP' };
        }

        await redis.del(key);
        return { valid: true, name: entry.name };
    }
}

export const otpService = new OtpService();
