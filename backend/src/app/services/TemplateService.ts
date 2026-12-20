import fs from 'fs';
import path from 'path';
import logger from '../common/logger';
import { NotFound, BusinessError } from '../common/error';
import { RenderedTemplate } from '../types/notification';
import { emailTemplates, smsTemplates, TemplateConfig } from '../../templates/config';

const serviceLogger = logger.child({ context: 'template-service' });

// In production, templates are in /app/src/templates (not compiled to dist)
// In development, relative path works. Use process.cwd() for consistency.
const TEMPLATES_DIR = path.join(process.cwd(), 'src/templates');

class TemplateService {
    private templateCache: Map<string, string> = new Map();

    private getTemplateConfig(code: string): { config: TemplateConfig; type: 'email' | 'sms' } {
        if (emailTemplates[code]) {
            return { config: emailTemplates[code], type: 'email' };
        }
        if (smsTemplates[code]) {
            return { config: smsTemplates[code], type: 'sms' };
        }
        throw new NotFound(`Template not found: ${code}`, 'AE-NOTIF002');
    }

    private loadTemplateFile(type: 'email' | 'sms', fileName: string): string {
        const cacheKey = `${type}/${fileName}`;

        if (this.templateCache.has(cacheKey)) {
            return this.templateCache.get(cacheKey)!;
        }

        const filePath = path.join(TEMPLATES_DIR, type, fileName);

        if (!fs.existsSync(filePath)) {
            throw new NotFound(`Template file not found: ${filePath}`, 'AE-NOTIF002');
        }

        const content = fs.readFileSync(filePath, 'utf-8');
        this.templateCache.set(cacheKey, content);

        return content;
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
        const { config, type } = this.getTemplateConfig(code);

        this.validateVariables(config.variables, variables, code);

        const bodyTemplate = this.loadTemplateFile(type, config.file);
        const body = this.render(bodyTemplate, variables);
        const subject = config.subject ? this.render(config.subject, variables) : null;

        serviceLogger.debug(
            { templateCode: code, variablesCount: Object.keys(variables).length },
            'Template rendered'
        );

        return { subject, body };
    }

    validateVariables(
        requiredVariables: string[],
        variables: Record<string, string>,
        templateCode: string
    ): void {
        const providedKeys = Object.keys(variables);

        const missingVariables = requiredVariables.filter(
            (v) => !providedKeys.includes(v) && !variables[v]
        );

        if (missingVariables.length > 0) {
            serviceLogger.warn({ templateCode, missingVariables }, 'Missing template variables');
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

    clearCache(): void {
        this.templateCache.clear();
        serviceLogger.info('Template cache cleared');
    }

    getAvailableTemplates(): { email: string[]; sms: string[] } {
        return {
            email: Object.keys(emailTemplates),
            sms: Object.keys(smsTemplates),
        };
    }
}

export const templateService = new TemplateService();
