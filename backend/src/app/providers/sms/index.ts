import { env } from '../../common/config';
import logger from '../../common/logger';
import { ISmsProvider } from '../../types/notification';
import { Msg91Provider } from './Msg91Provider';
import { TwilioProvider } from './TwilioProvider';
import { SnsProvider } from './SnsProvider';
import { MockSmsProvider } from './MockSmsProvider';

export { ISmsProvider } from '../../types/notification';
export { Msg91Provider } from './Msg91Provider';
export { TwilioProvider } from './TwilioProvider';
export { SnsProvider } from './SnsProvider';
export { MockSmsProvider } from './MockSmsProvider';

const providerLogger = logger.child({ context: 'sms-provider-factory' });

let primaryProvider: ISmsProvider | null = null;
let fallbackProvider: ISmsProvider | null = null;

type ProviderType = 'msg91' | 'sns' | 'twilio';

function createProvider(type: ProviderType): ISmsProvider | null {
    switch (type) {
        case 'msg91':
            if (env.notification.sms.msg91.authKey) {
                return new Msg91Provider();
            }
            return null;
        case 'sns':
            if (env.aws.accessKeyId && env.aws.secretAccessKey) {
                return new SnsProvider();
            }
            return null;
        case 'twilio':
            if (env.notification.sms.twilio.accountSid && env.notification.sms.twilio.authToken) {
                return new TwilioProvider();
            }
            return null;
        default:
            return null;
    }
}

function getAvailableProviders(): ProviderType[] {
    const available: ProviderType[] = [];

    if (env.notification.sms.msg91.authKey) {
        available.push('msg91');
    }
    if (env.aws.accessKeyId && env.aws.secretAccessKey) {
        available.push('sns');
    }
    if (env.notification.sms.twilio.accountSid && env.notification.sms.twilio.authToken) {
        available.push('twilio');
    }

    return available;
}

export function getSmsProvider(): ISmsProvider {
    if (primaryProvider) {
        return primaryProvider;
    }

    if (env.notification.smsUseMock) {
        providerLogger.info('Using mock SMS provider');
        primaryProvider = new MockSmsProvider();
        return primaryProvider;
    }

    const configuredPrimary = env.notification.sms.primaryProvider;
    const available = getAvailableProviders();

    providerLogger.info(
        {
            configuredPrimary,
            availableProviders: available,
        },
        'Initializing SMS provider'
    );

    // Try to use the configured primary provider
    primaryProvider = createProvider(configuredPrimary);

    if (primaryProvider) {
        providerLogger.info(
            `Using ${configuredPrimary.toUpperCase()} as primary SMS provider (configured)`
        );
        return primaryProvider;
    }

    // Configured primary not available, fall back to first available
    providerLogger.warn(
        `Configured primary provider '${configuredPrimary}' not available, checking alternatives`
    );

    // Priority order if configured primary is unavailable: msg91 > sns > twilio
    const fallbackOrder: ProviderType[] = ['msg91', 'sns', 'twilio'];

    for (const providerType of fallbackOrder) {
        if (providerType !== configuredPrimary) {
            primaryProvider = createProvider(providerType);
            if (primaryProvider) {
                providerLogger.info(
                    `Using ${providerType.toUpperCase()} as primary SMS provider (fallback)`
                );
                return primaryProvider;
            }
        }
    }

    // No real provider available, use mock
    providerLogger.warn('No SMS provider configured, using mock provider');
    primaryProvider = new MockSmsProvider();
    return primaryProvider;
}

export function getFallbackSmsProvider(): ISmsProvider | null {
    if (fallbackProvider !== undefined && fallbackProvider !== null) {
        return fallbackProvider;
    }

    if (env.notification.smsUseMock) {
        fallbackProvider = null;
        return null;
    }

    const configuredPrimary = env.notification.sms.primaryProvider;
    const available = getAvailableProviders();

    // Remove the primary from available list to get potential fallbacks
    const fallbackCandidates = available.filter((p) => p !== configuredPrimary);

    if (fallbackCandidates.length === 0) {
        providerLogger.info('No fallback SMS provider available');
        fallbackProvider = null;
        return null;
    }

    // Use first available fallback
    // Priority: If primary is msg91, use sns. If primary is sns, use msg91.
    const fallbackPriority: ProviderType[] =
        configuredPrimary === 'msg91'
            ? ['sns', 'twilio']
            : configuredPrimary === 'sns'
              ? ['msg91', 'twilio']
              : ['msg91', 'sns'];

    for (const providerType of fallbackPriority) {
        if (fallbackCandidates.includes(providerType)) {
            fallbackProvider = createProvider(providerType);
            if (fallbackProvider) {
                providerLogger.info(
                    `Using ${providerType.toUpperCase()} as fallback SMS provider (primary: ${configuredPrimary.toUpperCase()})`
                );
                return fallbackProvider;
            }
        }
    }

    providerLogger.info('No fallback SMS provider available');
    fallbackProvider = null;
    return null;
}

export async function sendSmsWithFallback(
    provider: ISmsProvider,
    fallback: ISmsProvider | null,
    payload: Parameters<ISmsProvider['send']>[0]
): ReturnType<ISmsProvider['send']> {
    const startTime = Date.now();

    // Try primary provider
    const result = await provider.send(payload);

    if (result.success) {
        providerLogger.debug(
            {
                provider: provider.name,
                latency: Date.now() - startTime,
                messageId: result.messageId,
            },
            'SMS sent via primary provider'
        );
        return result;
    }

    // Primary failed - try fallback if available
    if (fallback) {
        providerLogger.warn(
            {
                primaryProvider: provider.name,
                fallbackProvider: fallback.name,
                primaryError: result.error,
                primaryErrorCode: result.errorCode,
            },
            'Primary SMS provider failed, attempting fallback'
        );

        const fallbackResult = await fallback.send(payload);
        const totalLatency = Date.now() - startTime;

        if (fallbackResult.success) {
            providerLogger.info(
                {
                    fallbackProvider: fallback.name,
                    totalLatency,
                    messageId: fallbackResult.messageId,
                },
                'SMS sent via fallback provider after primary failure'
            );
        } else {
            providerLogger.error(
                {
                    primaryProvider: provider.name,
                    primaryError: result.error,
                    fallbackProvider: fallback.name,
                    fallbackError: fallbackResult.error,
                    totalLatency,
                },
                'Both primary and fallback SMS providers failed'
            );
        }

        return fallbackResult;
    }

    // No fallback available
    providerLogger.error(
        {
            provider: provider.name,
            error: result.error,
            errorCode: result.errorCode,
            latency: Date.now() - startTime,
        },
        'SMS send failed (no fallback available)'
    );

    return result;
}

export function resetProviders(): void {
    primaryProvider = null;
    fallbackProvider = null;
    providerLogger.debug('SMS providers reset');
}

export function getProviderConfig(): {
    primary: string;
    fallback: string | null;
    available: string[];
} {
    const primary = getSmsProvider();
    const fallback = getFallbackSmsProvider();
    const available = getAvailableProviders();

    return {
        primary: primary.name,
        fallback: fallback?.name || null,
        available,
    };
}
