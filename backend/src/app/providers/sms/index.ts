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

export function getSmsProvider(): ISmsProvider {
    if (primaryProvider) {
        return primaryProvider;
    }

    if (env.notification.smsUseMock) {
        providerLogger.info('Using mock SMS provider');
        primaryProvider = new MockSmsProvider();
        return primaryProvider;
    }

    // Priority: AWS SNS > MSG91 > Twilio > Mock
    if (env.aws.accessKeyId && env.aws.secretAccessKey) {
        providerLogger.info('Using AWS SNS as primary SMS provider');
        primaryProvider = new SnsProvider();
    } else if (env.notification.sms.msg91.authKey) {
        providerLogger.info('Using MSG91 as primary SMS provider');
        primaryProvider = new Msg91Provider();
    } else if (env.notification.sms.twilio.accountSid) {
        providerLogger.info('Using Twilio as primary SMS provider');
        primaryProvider = new TwilioProvider();
    } else {
        providerLogger.warn('No SMS provider configured, using mock provider');
        primaryProvider = new MockSmsProvider();
    }

    return primaryProvider;
}

export function getFallbackSmsProvider(): ISmsProvider | null {
    if (fallbackProvider !== null) {
        return fallbackProvider;
    }

    if (env.notification.smsUseMock) {
        return null;
    }

    if (env.notification.sms.msg91.authKey && env.notification.sms.twilio.accountSid) {
        providerLogger.info('Using Twilio as fallback SMS provider');
        fallbackProvider = new TwilioProvider();
        return fallbackProvider;
    }

    return null;
}

export async function sendSmsWithFallback(
    provider: ISmsProvider,
    fallback: ISmsProvider | null,
    payload: Parameters<ISmsProvider['send']>[0]
): ReturnType<ISmsProvider['send']> {
    const result = await provider.send(payload);

    if (!result.success && fallback) {
        providerLogger.warn(
            { primaryProvider: provider.name, error: result.error },
            'Primary SMS provider failed, trying fallback'
        );
        return fallback.send(payload);
    }

    return result;
}
