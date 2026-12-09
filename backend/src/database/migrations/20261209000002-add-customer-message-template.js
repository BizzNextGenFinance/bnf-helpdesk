'use strict';
const { v4: uuidv4 } = require('uuid');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface) {
        const now = new Date();

        // Add customer message notification template for agent email
        await queryInterface.bulkInsert('notification_templates', [
            {
                id: uuidv4(),
                code: 'CUSTOMER_MESSAGE_TO_AGENT',
                name: 'Customer Message Notification to Agent',
                channel: 'EMAIL',
                subject: 'Re: [{{caseNumber}}] New message from {{customerName}}',
                body_template: `New message from customer:

---
{{customerMessage}}
---

Case: {{caseNumber}}
Customer: {{customerName}}
Category: {{categoryName}}

Reply to this email to respond to the customer.

---
BNF Helpdesk`,
                variables: ['caseNumber', 'customerName', 'customerMessage', 'categoryName'],
                is_active: true,
                created_at: now,
                updated_at: now,
            },
        ]);

        // Update CASE_ASSIGNED_INTERNAL template to include customerQuery
        await queryInterface.sequelize.query(`
            UPDATE notification_templates
            SET body_template = 'NEW CASE ASSIGNED

A new case has been assigned to you:

Case Number: {{caseNumber}}
Customer Name: {{customerName}}
Category: {{categoryName}}
Priority: {{priority}}
Channel: {{channel}}

Customer Query:
---
{{customerQuery}}
---

Reply to this email to respond to the customer directly.

---
BNF Helpdesk',
                variables = ARRAY['caseNumber', 'customerName', 'categoryName', 'priority', 'channel', 'customerQuery'],
                updated_at = NOW()
            WHERE code = 'CASE_ASSIGNED_INTERNAL'
        `);
    },

    async down(queryInterface) {
        await queryInterface.bulkDelete('notification_templates', {
            code: 'CUSTOMER_MESSAGE_TO_AGENT',
        });

        // Revert CASE_ASSIGNED_INTERNAL template
        await queryInterface.sequelize.query(`
            UPDATE notification_templates
            SET body_template = 'NEW CASE ASSIGNED

A new case has been assigned to you:

Case Number: {{caseNumber}}
Customer Name: {{customerName}}
Category: {{categoryName}}
Priority: {{priority}}
Channel: {{channel}}

Please review and acknowledge within the acknowledgement SLA timeline.

---
BNF Helpdesk',
                variables = ARRAY['caseNumber', 'customerName', 'categoryName', 'priority', 'channel'],
                updated_at = NOW()
            WHERE code = 'CASE_ASSIGNED_INTERNAL'
        `);
    },
};
