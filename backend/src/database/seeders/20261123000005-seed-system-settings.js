'use strict';
const { v4: uuidv4 } = require('uuid');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface) {
        const now = new Date();

        const settings = [
            // Business Hours Configuration
            {
                id: uuidv4(),
                key: 'BUSINESS_HOURS_START',
                value: '09:00',
                data_type: 'STRING',
                description: 'Business hours start time (24h format)',
                is_editable: true,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                key: 'BUSINESS_HOURS_END',
                value: '18:00',
                data_type: 'STRING',
                description: 'Business hours end time (24h format)',
                is_editable: true,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                key: 'BUSINESS_DAYS',
                value: JSON.stringify(['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY']),
                data_type: 'JSON',
                description: 'Working days of the week',
                is_editable: true,
                created_at: now,
                updated_at: now,
            },

            // Session Configuration
            {
                id: uuidv4(),
                key: 'CUSTOMER_SESSION_TIMEOUT_MINUTES',
                value: '30',
                data_type: 'NUMBER',
                description: 'Customer session timeout in minutes',
                is_editable: true,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                key: 'OTP_EXPIRY_MINUTES',
                value: '5',
                data_type: 'NUMBER',
                description: 'OTP validity period in minutes',
                is_editable: true,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                key: 'MAX_OTP_ATTEMPTS',
                value: '3',
                data_type: 'NUMBER',
                description: 'Maximum OTP verification attempts',
                is_editable: true,
                created_at: now,
                updated_at: now,
            },

            // Case Configuration
            {
                id: uuidv4(),
                key: 'AUTO_CLOSE_DAYS',
                value: '7',
                data_type: 'NUMBER',
                description: 'Days after resolution to auto-close case if no customer response',
                is_editable: true,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                key: 'MAX_REOPEN_COUNT',
                value: '3',
                data_type: 'NUMBER',
                description: 'Maximum times a case can be reopened',
                is_editable: true,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                key: 'ESCALATION_ON_REOPEN_COUNT',
                value: '2',
                data_type: 'NUMBER',
                description: 'Number of reopens after which case is auto-escalated',
                is_editable: true,
                created_at: now,
                updated_at: now,
            },

            // AI Configuration
            {
                id: uuidv4(),
                key: 'AI_ENABLED',
                value: 'true',
                data_type: 'BOOLEAN',
                description: 'Global AI toggle - when disabled, all chats go directly to human agents',
                is_editable: true,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                key: 'AI_HANDOVER_THRESHOLD',
                value: '0.6',
                data_type: 'NUMBER',
                description: 'Confidence threshold below which AI hands over to agent',
                is_editable: true,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                key: 'AI_MAX_CONVERSATION_TURNS',
                value: '10',
                data_type: 'NUMBER',
                description: 'Maximum AI conversation turns before auto-handover',
                is_editable: true,
                created_at: now,
                updated_at: now,
            },

            // Notification Configuration
            {
                id: uuidv4(),
                key: 'NOTIFICATION_RETRY_MAX_ATTEMPTS',
                value: '3',
                data_type: 'NUMBER',
                description: 'Maximum retry attempts for failed notifications',
                is_editable: true,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                key: 'CSAT_COLLECTION_ENABLED',
                value: 'true',
                data_type: 'BOOLEAN',
                description: 'Enable CSAT score collection after case closure',
                is_editable: true,
                created_at: now,
                updated_at: now,
            },

            // Company Information
            {
                id: uuidv4(),
                key: 'COMPANY_NAME',
                value: 'Business NextGen Finance',
                data_type: 'STRING',
                description: 'Company name for notifications and branding',
                is_editable: true,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                key: 'COMPANY_SHORT_NAME',
                value: 'BNF',
                data_type: 'STRING',
                description: 'Company short name/abbreviation',
                is_editable: false,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                key: 'SUPPORT_EMAIL',
                value: 'support@bnf.com',
                data_type: 'STRING',
                description: 'Customer support email address',
                is_editable: true,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                key: 'SUPPORT_PHONE',
                value: '1800-XXX-XXXX',
                data_type: 'STRING',
                description: 'Customer support phone number',
                is_editable: true,
                created_at: now,
                updated_at: now,
            },
        ];

        await queryInterface.bulkInsert('system_settings', settings);
    },

    async down(queryInterface) {
        await queryInterface.bulkDelete('system_settings', null, {});
    }
};
