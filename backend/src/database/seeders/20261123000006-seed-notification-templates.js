'use strict';
const { v4: uuidv4 } = require('uuid');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface) {
        const now = new Date();

        const templates = [
            // Customer SMS Templates
            {
                id: uuidv4(),
                code: 'CASE_ACK_SMS',
                name: 'Case Acknowledgement SMS',
                channel: 'SMS',
                subject: null,
                body_template: 'Dear {{customerName}}, your complaint {{caseNumber}} has been registered with BNF Helpdesk. We will address it within the specified timeline. For any queries, contact our support team.',
                variables: ['customerName', 'caseNumber'],
                is_active: true,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                code: 'CASE_RESOLVED_SMS',
                name: 'Case Resolved SMS',
                channel: 'SMS',
                subject: null,
                body_template: 'Dear {{customerName}}, your complaint {{caseNumber}} has been resolved. Resolution: {{resolutionSummary}}. If not satisfied, please contact us within 7 days.',
                variables: ['customerName', 'caseNumber', 'resolutionSummary'],
                is_active: true,
                created_at: now,
                updated_at: now,
            },

            // Customer Email Templates
            {
                id: uuidv4(),
                code: 'CASE_ACK_EMAIL',
                name: 'Case Acknowledgement Email',
                channel: 'EMAIL',
                subject: 'Your complaint {{caseNumber}} has been registered - BNF Helpdesk',
                body_template: `Dear {{customerName}},

Thank you for contacting BNF Helpdesk.

Your complaint has been successfully registered with the following details:

Case Number: {{caseNumber}}
Category: {{categoryName}}
Status: {{status}}

Our team will review your complaint and respond within the stipulated timeline as per RBI guidelines.

For any updates, you can track your case using the case number provided above.

Best regards,
BNF Customer Support Team

---
This is an automated message. Please do not reply to this email.`,
                variables: ['customerName', 'caseNumber', 'categoryName', 'status'],
                is_active: true,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                code: 'CASE_RESOLVED_EMAIL',
                name: 'Case Resolved Email',
                channel: 'EMAIL',
                subject: 'Your complaint {{caseNumber}} has been resolved - BNF Helpdesk',
                body_template: `Dear {{customerName}},

We are pleased to inform you that your complaint has been resolved.

Case Number: {{caseNumber}}
Resolution Summary: {{resolutionSummary}}
Resolved By: {{agentName}}

If you are not satisfied with the resolution, you have the option to:
1. Reopen this case by replying to this email within 7 days
2. Escalate to our Grievance Redressal Officer
3. Contact the Banking Ombudsman

Your feedback is valuable to us. Please take a moment to rate our service.

Best regards,
BNF Customer Support Team

---
This is an automated message. For further assistance, please contact our support team.`,
                variables: ['customerName', 'caseNumber', 'resolutionSummary', 'agentName'],
                is_active: true,
                created_at: now,
                updated_at: now,
            },

            // Internal Staff Templates
            {
                id: uuidv4(),
                code: 'CASE_ESCALATED_INTERNAL',
                name: 'Case Escalation Alert',
                channel: 'EMAIL',
                subject: '[ESCALATION] Case {{caseNumber}} requires attention',
                body_template: `ESCALATION ALERT

A case has been escalated and requires your immediate attention.

Case Number: {{caseNumber}}
Customer Name: {{customerName}}
Priority: {{priority}}
Escalated By: {{agentName}}
Reason: {{escalationReason}}

Please review and take appropriate action at the earliest.

---
BNF Helpdesk Internal Alert`,
                variables: ['caseNumber', 'customerName', 'priority', 'agentName', 'escalationReason'],
                is_active: true,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                code: 'SLA_WARNING_INTERNAL',
                name: 'SLA Warning Alert',
                channel: 'EMAIL',
                subject: '[SLA WARNING] Case {{caseNumber}} approaching deadline',
                body_template: `SLA WARNING

The following case is approaching its SLA deadline:

Case Number: {{caseNumber}}
Customer Name: {{customerName}}
SLA Type: {{slaType}}
Deadline: {{slaDeadline}}
Assigned To: {{agentName}}

Please take immediate action to prevent an SLA breach.

---
BNF Helpdesk SLA Monitor`,
                variables: ['caseNumber', 'customerName', 'slaType', 'slaDeadline', 'agentName'],
                is_active: true,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                code: 'SLA_BREACH_INTERNAL',
                name: 'SLA Breach Alert',
                channel: 'EMAIL',
                subject: '[SLA BREACH] Case {{caseNumber}} has breached SLA',
                body_template: `SLA BREACH ALERT

The following case has breached its SLA:

Case Number: {{caseNumber}}
Customer Name: {{customerName}}
SLA Type: {{slaType}}
Deadline Was: {{slaDeadline}}
Assigned To: {{agentName}}

This breach requires immediate escalation and resolution.

Please investigate the cause and update case status immediately.

---
BNF Helpdesk SLA Monitor`,
                variables: ['caseNumber', 'customerName', 'slaType', 'slaDeadline', 'agentName'],
                is_active: true,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                code: 'CASE_ASSIGNED_INTERNAL',
                name: 'Case Assignment Notification',
                channel: 'EMAIL',
                subject: 'New case assigned: {{caseNumber}}',
                body_template: `NEW CASE ASSIGNED

A new case has been assigned to you:

Case Number: {{caseNumber}}
Customer Name: {{customerName}}
Category: {{categoryName}}
Priority: {{priority}}
Channel: {{channel}}

Please review and acknowledge within the acknowledgement SLA timeline.

---
BNF Helpdesk`,
                variables: ['caseNumber', 'customerName', 'categoryName', 'priority', 'channel'],
                is_active: true,
                created_at: now,
                updated_at: now,
            },
        ];

        await queryInterface.bulkInsert('notification_templates', templates);
    },

    async down(queryInterface) {
        await queryInterface.bulkDelete('notification_templates', null, {});
    }
};
