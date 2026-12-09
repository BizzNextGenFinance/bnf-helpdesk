'use strict';

const CASE_ASSIGNED_HTML = `<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f5f5f5;">
    <table cellpadding="0" cellspacing="0" width="100%" style="background-color: #f5f5f5; padding: 20px 0;">
        <tr>
            <td align="center">
                <table cellpadding="0" cellspacing="0" width="600" style="background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                    <!-- Header -->
                    <tr>
                        <td style="background: linear-gradient(135deg, #1a365d 0%, #2563eb 100%); padding: 30px 40px; border-radius: 8px 8px 0 0;">
                            <h1 style="margin: 0; color: #ffffff; font-size: 24px; font-weight: 600;">
                                New Case Assigned
                            </h1>
                        </td>
                    </tr>

                    <!-- Body -->
                    <tr>
                        <td style="padding: 40px;">
                            <p style="margin: 0 0 20px; color: #374151; font-size: 16px; line-height: 1.6;">
                                A new case has been assigned to you. Please review the customer query below and respond.
                            </p>

                            <!-- Case Details Card -->
                            <table cellpadding="0" cellspacing="0" width="100%" style="background-color: #f8fafc; border-radius: 8px; border: 1px solid #e2e8f0; margin-bottom: 24px;">
                                <tr>
                                    <td style="padding: 24px;">
                                        <table cellpadding="0" cellspacing="0" width="100%">
                                            <tr>
                                                <td style="padding: 8px 0; border-bottom: 1px solid #e2e8f0;">
                                                    <span style="color: #6b7280; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px;">Case Number</span>
                                                    <p style="margin: 4px 0 0; color: #1f2937; font-size: 18px; font-weight: 600;">{{caseNumber}}</p>
                                                </td>
                                            </tr>
                                            <tr>
                                                <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0;">
                                                    <span style="color: #6b7280; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px;">Customer Name</span>
                                                    <p style="margin: 4px 0 0; color: #1f2937; font-size: 16px;">{{customerName}}</p>
                                                </td>
                                            </tr>
                                            <tr>
                                                <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0;">
                                                    <span style="color: #6b7280; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px;">Category</span>
                                                    <p style="margin: 4px 0 0; color: #1f2937; font-size: 16px;">{{categoryName}}</p>
                                                </td>
                                            </tr>
                                            <tr>
                                                <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0;">
                                                    <span style="color: #6b7280; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px;">Priority</span>
                                                    <p style="margin: 4px 0 0;">
                                                        <span style="display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 14px; font-weight: 500; background-color: #fef3c7; color: #92400e;">{{priority}}</span>
                                                    </p>
                                                </td>
                                            </tr>
                                            <tr>
                                                <td style="padding: 12px 0;">
                                                    <span style="color: #6b7280; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px;">Channel</span>
                                                    <p style="margin: 4px 0 0; color: #1f2937; font-size: 16px;">{{channel}}</p>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>

                            <!-- Customer Query Section -->
                            <table cellpadding="0" cellspacing="0" width="100%" style="background-color: #eff6ff; border-radius: 8px; border: 1px solid #bfdbfe; margin-bottom: 24px;">
                                <tr>
                                    <td style="padding: 20px 24px;">
                                        <span style="color: #1e40af; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; font-weight: 600;">Customer Query</span>
                                        <p style="margin: 12px 0 0; color: #1f2937; font-size: 15px; line-height: 1.6; white-space: pre-wrap;">{{customerQuery}}</p>
                                    </td>
                                </tr>
                            </table>

                            <!-- Reply Instructions -->
                            <table cellpadding="0" cellspacing="0" width="100%" style="background-color: #fef3c7; border-radius: 8px; border: 1px solid #fcd34d; margin-bottom: 24px;">
                                <tr>
                                    <td style="padding: 16px 24px;">
                                        <p style="margin: 0; color: #92400e; font-size: 14px; line-height: 1.5;">
                                            <strong>To respond:</strong> Simply reply to this email. Your response will be automatically sent to the customer via their original channel ({{channel}}).
                                        </p>
                                    </td>
                                </tr>
                            </table>

                            <p style="margin: 0; color: #6b7280; font-size: 14px; text-align: center;">
                                Please respond within the SLA timeline.
                            </p>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #f8fafc; padding: 24px 40px; border-radius: 0 0 8px 8px; border-top: 1px solid #e2e8f0;">
                            <p style="margin: 0; color: #6b7280; font-size: 13px; text-align: center;">
                                This is an automated message from BNF Helpdesk.<br>
                                © 2026 Business NextGen Finance Ltd. All rights reserved.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>`;

const CUSTOMER_MESSAGE_HTML = `<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f5f5f5;">
    <table cellpadding="0" cellspacing="0" width="100%" style="background-color: #f5f5f5; padding: 20px 0;">
        <tr>
            <td align="center">
                <table cellpadding="0" cellspacing="0" width="600" style="background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                    <!-- Header -->
                    <tr>
                        <td style="background: linear-gradient(135deg, #065f46 0%, #10b981 100%); padding: 24px 40px; border-radius: 8px 8px 0 0;">
                            <h1 style="margin: 0; color: #ffffff; font-size: 20px; font-weight: 600;">
                                New Message from Customer
                            </h1>
                        </td>
                    </tr>

                    <!-- Body -->
                    <tr>
                        <td style="padding: 32px 40px;">
                            <!-- Case Info -->
                            <table cellpadding="0" cellspacing="0" width="100%" style="margin-bottom: 20px;">
                                <tr>
                                    <td>
                                        <span style="color: #6b7280; font-size: 13px;">Case:</span>
                                        <span style="color: #1f2937; font-size: 14px; font-weight: 600; margin-left: 8px;">{{caseNumber}}</span>
                                        <span style="color: #6b7280; font-size: 13px; margin-left: 16px;">Customer:</span>
                                        <span style="color: #1f2937; font-size: 14px; margin-left: 8px;">{{customerName}}</span>
                                    </td>
                                </tr>
                            </table>

                            <!-- Customer Message -->
                            <table cellpadding="0" cellspacing="0" width="100%" style="background-color: #f0fdf4; border-radius: 8px; border-left: 4px solid #10b981;">
                                <tr>
                                    <td style="padding: 20px 24px;">
                                        <p style="margin: 0; color: #1f2937; font-size: 15px; line-height: 1.6; white-space: pre-wrap;">{{customerMessage}}</p>
                                    </td>
                                </tr>
                            </table>

                            <!-- Reply Instructions -->
                            <p style="margin: 24px 0 0; color: #6b7280; font-size: 14px; text-align: center;">
                                Reply to this email to respond to the customer.
                            </p>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #f8fafc; padding: 16px 40px; border-radius: 0 0 8px 8px; border-top: 1px solid #e2e8f0;">
                            <p style="margin: 0; color: #9ca3af; font-size: 12px; text-align: center;">
                                BNF Helpdesk
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>`;

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface) {
        // Restore CASE_ASSIGNED_INTERNAL HTML template
        await queryInterface.sequelize.query(`
            UPDATE notification_templates
            SET
                subject = '[{{caseNumber}}] New Case Assigned - {{customerName}}',
                body_template = $1,
                variables = ARRAY['caseNumber', 'customerName', 'categoryName', 'priority', 'channel', 'customerQuery'],
                updated_at = NOW()
            WHERE code = 'CASE_ASSIGNED_INTERNAL'
        `, {
            bind: [CASE_ASSIGNED_HTML],
        });

        // Update CUSTOMER_MESSAGE_TO_AGENT to HTML template
        await queryInterface.sequelize.query(`
            UPDATE notification_templates
            SET
                body_template = $1,
                updated_at = NOW()
            WHERE code = 'CUSTOMER_MESSAGE_TO_AGENT'
        `, {
            bind: [CUSTOMER_MESSAGE_HTML],
        });
    },

    async down(queryInterface) {
        // Revert to plain text templates
        await queryInterface.sequelize.query(`
            UPDATE notification_templates
            SET
                subject = 'New case assigned: {{caseNumber}}',
                body_template = 'NEW CASE ASSIGNED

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

        await queryInterface.sequelize.query(`
            UPDATE notification_templates
            SET
                body_template = 'New message from customer:

---
{{customerMessage}}
---

Case: {{caseNumber}}
Customer: {{customerName}}
Category: {{categoryName}}

Reply to this email to respond to the customer.

---
BNF Helpdesk',
                updated_at = NOW()
            WHERE code = 'CUSTOMER_MESSAGE_TO_AGENT'
        `);
    },
};
