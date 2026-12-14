export interface TemplateConfig {
    file: string;
    subject?: string;
    variables: string[];
}

export const emailTemplates: Record<string, TemplateConfig> = {
    CASE_ASSIGNED_INTERNAL: {
        file: 'case-assigned.html',
        subject: '[{{caseNumber}}] New Case Assigned - {{customerName}}',
        variables: [
            'caseNumber',
            'customerName',
            'categoryName',
            'priority',
            'channel',
            'customerQuery',
        ],
    },
    CUSTOMER_MESSAGE_TO_AGENT: {
        file: 'customer-message.html',
        subject: 'Re: [{{caseNumber}}] New Case Assigned - {{customerName}}',
        variables: ['caseNumber', 'customerName', 'customerMessage', 'categoryName'],
    },
    CASE_ACK_EMAIL: {
        file: 'case-ack.html',
        subject: 'Your complaint {{caseNumber}} has been registered - BNF Helpdesk',
        variables: ['customerName', 'caseNumber', 'categoryName', 'status'],
    },
    CASE_RESOLVED_EMAIL: {
        file: 'case-resolved.html',
        subject: 'Your complaint {{caseNumber}} has been resolved - BNF Helpdesk',
        variables: ['customerName', 'caseNumber', 'resolutionSummary', 'agentName'],
    },
    CASE_ESCALATED_INTERNAL: {
        file: 'case-escalated.html',
        subject: '[ESCALATION] Case {{caseNumber}} requires attention',
        variables: ['caseNumber', 'customerName', 'priority', 'agentName', 'escalationReason'],
    },
    SLA_WARNING_INTERNAL: {
        file: 'sla-warning.html',
        subject: '[SLA WARNING] Case {{caseNumber}} approaching deadline',
        variables: ['caseNumber', 'customerName', 'slaType', 'slaDeadline', 'agentName'],
    },
    SLA_BREACH_INTERNAL: {
        file: 'sla-breach.html',
        subject: '[SLA BREACH] Case {{caseNumber}} has breached SLA',
        variables: ['caseNumber', 'customerName', 'slaType', 'slaDeadline', 'agentName'],
    },
};

export const smsTemplates: Record<string, TemplateConfig> = {
    CASE_ACK_SMS: {
        file: 'case-ack.txt',
        variables: ['customerName', 'caseNumber'],
    },
    CASE_RESOLVED_SMS: {
        file: 'case-resolved.txt',
        variables: ['customerName', 'caseNumber', 'resolutionSummary'],
    },
};
