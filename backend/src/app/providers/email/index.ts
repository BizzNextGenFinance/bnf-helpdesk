import { env } from '../../common/config';
import logger from '../../common/logger';
import { IEmailProvider } from '../../types/notification';
import { SesProvider } from './SesProvider';
import { MockEmailProvider } from './MockEmailProvider';

export { IEmailProvider } from '../../types/notification';
export { SesProvider } from './SesProvider';
export { MockEmailProvider } from './MockEmailProvider';

const providerLogger = logger.child({ context: 'email-provider-factory' });

let emailProvider: IEmailProvider | null = null;

export function getEmailProvider(): IEmailProvider {
    if (emailProvider) {
        return emailProvider;
    }

    if (env.notification.emailUseMock) {
        providerLogger.info('Using mock email provider');
        emailProvider = new MockEmailProvider();
        return emailProvider;
    }

    if (env.aws.accessKeyId && env.aws.secretAccessKey) {
        providerLogger.info('Using AWS SES as email provider');
        emailProvider = new SesProvider();
    } else {
        providerLogger.warn('No email provider configured, using mock provider');
        emailProvider = new MockEmailProvider();
    }

    return emailProvider;
}
