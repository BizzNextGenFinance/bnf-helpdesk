'use strict';
const { v4: uuidv4 } = require('uuid');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface) {
        const now = new Date();

        const queues = [
            {
                id: uuidv4(),
                code: 'GENERAL',
                name: 'General Queue',
                description: 'Default queue for general customer service inquiries',
                is_gro_queue: false,
                is_active: true,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                code: 'LOAN_SERVICE',
                name: 'Loan Services Queue',
                description: 'Queue for loan-related queries and complaints',
                is_gro_queue: false,
                is_active: true,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                code: 'COLLECTION',
                name: 'Collections Queue',
                description: 'Queue for EMI and collection related issues',
                is_gro_queue: false,
                is_active: true,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                code: 'GRO',
                name: 'GRO Queue',
                description: 'Grievance Redressal Officer queue for escalated cases',
                is_gro_queue: true,
                is_active: true,
                created_at: now,
                updated_at: now,
            },
        ];

        await queryInterface.bulkInsert('queues', queues);
    },

    async down(queryInterface) {
        await queryInterface.bulkDelete('queues', null, {});
    }
};
