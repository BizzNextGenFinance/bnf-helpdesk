import logger from '../common/logger';
import { NotFound, BusinessError } from '../common/error';
import { notificationTemplateRepository } from '../repositories';
import { NotificationTemplate, NotificationChannel } from '../models';
import { RenderedTemplate } from '../types/notification';

const serviceLogger = logger.child({ context: 'template-service' });

class TemplateService {
    async getTemplate(code: string): Promise<NotificationTemplate> {
        const template = await notificationTemplateRepository.findByCode(code);

        if (!template) {
            throw new NotFound(`Template not found: ${code}`, 'AE-NOTIF002');
        }

        return template;
    }

    async getActiveTemplate(code: string): Promise<NotificationTemplate> {
        const template = await this.getTemplate(code);

        if (!template.isActive) {
            throw new BusinessError(`Template is inactive: ${code}`, 'AE-NOTIF003');
        }

        return template;
    }

    async getTemplatesByChannel(channel: NotificationChannel): Promise<NotificationTemplate[]> {
        return notificationTemplateRepository.findByChannel(channel);
    }

    async getAllActiveTemplates(): Promise<NotificationTemplate[]> {
        return notificationTemplateRepository.findActive();
    }

    render(templateString: string, variables: Record<string, string>): string {
        let rendered = templateString;

        for (const [key, value] of Object.entries(variables)) {
            const placeholder = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
            rendered = rendered.replace(placeholder, value ?? '');
        }

        return rendered;
    }

    async renderTemplate(
        code: string,
        variables: Record<string, string>
    ): Promise<RenderedTemplate> {
        const template = await this.getActiveTemplate(code);

        this.validateVariables(template, variables);

        const body = this.render(template.bodyTemplate, variables);
        const subject = template.subject ? this.render(template.subject, variables) : null;

        serviceLogger.debug(
            { templateCode: code, variablesCount: Object.keys(variables).length },
            'Template rendered'
        );

        return { subject, body };
    }

    validateVariables(template: NotificationTemplate, variables: Record<string, string>): void {
        const requiredVariables = template.variables || [];
        const providedKeys = Object.keys(variables);

        const missingVariables = requiredVariables.filter(
            (v) => !providedKeys.includes(v) && !variables[v]
        );

        if (missingVariables.length > 0) {
            throw new BusinessError(
                `Missing required template variables: ${missingVariables.join(', ')}`,
                'AE-NOTIF004'
            );
        }
    }

    extractVariables(templateString: string): string[] {
        const regex = /{{(\s*\w+\s*)}}/g;
        const variables: string[] = [];
        let match;

        while ((match = regex.exec(templateString)) !== null) {
            const variable = match[1].trim();
            if (!variables.includes(variable)) {
                variables.push(variable);
            }
        }

        return variables;
    }

    async previewTemplate(
        code: string,
        sampleVariables?: Record<string, string>
    ): Promise<{ template: NotificationTemplate; preview: RenderedTemplate }> {
        const template = await this.getTemplate(code);

        const variables: Record<string, string> = {};
        for (const v of template.variables || []) {
            variables[v] = sampleVariables?.[v] || `[${v}]`;
        }

        const body = this.render(template.bodyTemplate, variables);
        const subject = template.subject ? this.render(template.subject, variables) : null;

        return {
            template,
            preview: { subject, body },
        };
    }
}

export const templateService = new TemplateService();
