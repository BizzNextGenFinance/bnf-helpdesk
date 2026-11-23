import { BaseRepository, BaseRepositoryOptions } from './BaseRepository';
import {
    NotificationTemplate,
    NotificationTemplateAttributes,
    NotificationTemplateCreationAttributes,
    NotificationChannel,
} from '../models';

export class NotificationTemplateRepository extends BaseRepository<
    NotificationTemplate,
    NotificationTemplateAttributes,
    NotificationTemplateCreationAttributes
> {
    constructor() {
        super(NotificationTemplate);
    }

    async findByCode(
        code: string,
        options?: BaseRepositoryOptions
    ): Promise<NotificationTemplate | null> {
        return this.findOne({ code } as never, options);
    }

    async findByChannel(
        channel: NotificationChannel,
        options?: BaseRepositoryOptions
    ): Promise<NotificationTemplate[]> {
        return this.findMany({ channel, isActive: true } as never, options);
    }

    async findActive(options?: BaseRepositoryOptions): Promise<NotificationTemplate[]> {
        return this.findMany({ isActive: true } as never, options);
    }

    async renderTemplate(
        code: string,
        data: Record<string, unknown>
    ): Promise<{ subject: string | null; body: string } | null> {
        const template = await this.findByCode(code);
        if (!template || !template.isActive) return null;

        let body = template.bodyTemplate;
        let subject = template.subject;

        for (const [key, value] of Object.entries(data)) {
            const placeholder = `{{${key}}}`;
            const stringValue = String(value ?? '');
            body = body.replace(new RegExp(placeholder, 'g'), stringValue);
            if (subject) {
                subject = subject.replace(new RegExp(placeholder, 'g'), stringValue);
            }
        }

        return { subject, body };
    }
}

export const notificationTemplateRepository = new NotificationTemplateRepository();
