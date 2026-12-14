import { Sequelize } from 'sequelize';

const sequelize = new Sequelize('bnf_helpdesk', 'postgres', 'Bnfl12348888', {
    host: 'bnf-helpdesk-db.cj486e0ciut0.ap-south-1.rds.amazonaws.com',
    dialect: 'postgres',
    dialectOptions: { ssl: { require: true, rejectUnauthorized: false } },
    logging: false,
});

const htmlTemplate = `<!DOCTYPE html>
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
                            <table cellpadding="0" cellspacing="0" width="100%" style="background-color: #fffbeb; border-radius: 8px; border: 1px solid #fcd34d; margin-bottom: 24px;">
                                <tr>
                                    <td style="padding: 20px 24px;">
                                        <span style="color: #92400e; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; font-weight: 600;">Customer Query</span>
                                        <p style="margin: 12px 0 0; color: #1f2937; font-size: 15px; line-height: 1.6; white-space: pre-wrap;">{{customerQuery}}</p>
                                    </td>
                                </tr>
                            </table>

                            <!-- Reply Instructions -->
                            <table cellpadding="0" cellspacing="0" width="100%" style="background-color: #ecfdf5; border-radius: 8px; border: 1px solid #6ee7b7; margin-bottom: 24px;">
                                <tr>
                                    <td style="padding: 16px 24px;">
                                        <p style="margin: 0; color: #065f46; font-size: 14px; line-height: 1.5;">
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

async function updateTemplate() {
    try {
        // Update both subject (with case number for IMAP identification) and body
        const [result] = await sequelize.query(
            `
            UPDATE notification_templates
            SET
                subject = '[{{caseNumber}}] New Case Assigned - {{customerName}}',
                body_template = $1,
                updated_at = NOW()
            WHERE code = 'CASE_ASSIGNED_INTERNAL'
            RETURNING code, name, subject
        `,
            {
                bind: [htmlTemplate],
            }
        );

        console.log('Template updated successfully:', result);
    } catch (error) {
        console.error('Error updating template:', error);
    } finally {
        await sequelize.close();
    }
}

updateTemplate();
