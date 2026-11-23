'use strict';
const { v4: uuidv4 } = require('uuid');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface) {
        const now = new Date();

        // Default SLA configurations (no category specified = applies to all)
        // Based on RBI guidelines and typical NBFC SLA requirements
        const slaConfigs = [
            // ACKNOWLEDGEMENT SLA - Within 1 hour for all priorities
            {
                id: uuidv4(),
                category_id: null,
                priority: 'CRITICAL',
                sla_type: 'ACKNOWLEDGEMENT',
                sla_minutes: 30, // 30 minutes for critical
                warning_threshold_percent: 80,
                use_business_hours: false, // 24/7 for acknowledgement
                is_active: true,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                category_id: null,
                priority: 'HIGH',
                sla_type: 'ACKNOWLEDGEMENT',
                sla_minutes: 60, // 1 hour
                warning_threshold_percent: 80,
                use_business_hours: false,
                is_active: true,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                category_id: null,
                priority: 'MEDIUM',
                sla_type: 'ACKNOWLEDGEMENT',
                sla_minutes: 120, // 2 hours
                warning_threshold_percent: 80,
                use_business_hours: true,
                is_active: true,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                category_id: null,
                priority: 'LOW',
                sla_type: 'ACKNOWLEDGEMENT',
                sla_minutes: 240, // 4 hours
                warning_threshold_percent: 80,
                use_business_hours: true,
                is_active: true,
                created_at: now,
                updated_at: now,
            },

            // FIRST_RESPONSE SLA
            {
                id: uuidv4(),
                category_id: null,
                priority: 'CRITICAL',
                sla_type: 'FIRST_RESPONSE',
                sla_minutes: 60, // 1 hour
                warning_threshold_percent: 80,
                use_business_hours: false,
                is_active: true,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                category_id: null,
                priority: 'HIGH',
                sla_type: 'FIRST_RESPONSE',
                sla_minutes: 240, // 4 hours
                warning_threshold_percent: 80,
                use_business_hours: true,
                is_active: true,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                category_id: null,
                priority: 'MEDIUM',
                sla_type: 'FIRST_RESPONSE',
                sla_minutes: 480, // 8 hours (1 business day)
                warning_threshold_percent: 80,
                use_business_hours: true,
                is_active: true,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                category_id: null,
                priority: 'LOW',
                sla_type: 'FIRST_RESPONSE',
                sla_minutes: 1440, // 24 hours
                warning_threshold_percent: 80,
                use_business_hours: true,
                is_active: true,
                created_at: now,
                updated_at: now,
            },

            // RESOLUTION SLA
            {
                id: uuidv4(),
                category_id: null,
                priority: 'CRITICAL',
                sla_type: 'RESOLUTION',
                sla_minutes: 1440, // 24 hours
                warning_threshold_percent: 80,
                use_business_hours: false,
                is_active: true,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                category_id: null,
                priority: 'HIGH',
                sla_type: 'RESOLUTION',
                sla_minutes: 2880, // 2 days (48 hours)
                warning_threshold_percent: 80,
                use_business_hours: true,
                is_active: true,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                category_id: null,
                priority: 'MEDIUM',
                sla_type: 'RESOLUTION',
                sla_minutes: 7200, // 5 days
                warning_threshold_percent: 80,
                use_business_hours: true,
                is_active: true,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                category_id: null,
                priority: 'LOW',
                sla_type: 'RESOLUTION',
                sla_minutes: 14400, // 10 days
                warning_threshold_percent: 80,
                use_business_hours: true,
                is_active: true,
                created_at: now,
                updated_at: now,
            },

            // REGULATORY SLA (RBI mandated - 30 days for all complaints)
            {
                id: uuidv4(),
                category_id: null,
                priority: null, // Applies to all priorities
                sla_type: 'REGULATORY',
                sla_minutes: 43200, // 30 days (calendar days)
                warning_threshold_percent: 70,
                use_business_hours: false, // Calendar days
                is_active: true,
                created_at: now,
                updated_at: now,
            },
        ];

        await queryInterface.bulkInsert('sla_configs', slaConfigs);
    },

    async down(queryInterface) {
        await queryInterface.bulkDelete('sla_configs', null, {});
    }
};
