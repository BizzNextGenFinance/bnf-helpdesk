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

    // Use SES provider - it will use IAM task role in ECS or explicit credentials
    // AWS SDK automatically picks up credentials from environment/IAM role
    providerLogger.info('Using AWS SES as email provider');
    emailProvider = new SesProvider();

    return emailProvider;
}
