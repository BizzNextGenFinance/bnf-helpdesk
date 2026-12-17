'use strict';
const { v4: uuidv4 } = require('uuid');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface) {
        const now = new Date();

        // Get queue IDs
        const queues = await queryInterface.sequelize.query(
            'SELECT id, code FROM queues',
            { type: queryInterface.sequelize.QueryTypes.SELECT }
        );

        const queueMap = {};
        for (const queue of queues) {
            queueMap[queue.code] = queue.id;
        }

        // Parent Categories
        const parentCategories = [
            {
                id: uuidv4(),
                code: 'LOAN_RELATED',
                name: 'Loan Related',
                description: 'Issues related to loan disbursement, documentation, and processing',
                parent_id: null,
                default_queue_id: queueMap['LOAN_SERVICE'],
                is_sensitive: false,
                requires_loan: true,
                is_active: true,
                sort_order: 1,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                code: 'EMI_PAYMENT',
                name: 'EMI & Payment',
                description: 'Issues related to EMI payments, collections, and receipts',
                parent_id: null,
                default_queue_id: queueMap['COLLECTION'],
                is_sensitive: false,
                requires_loan: true,
                is_active: true,
                sort_order: 2,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                code: 'DOCUMENTATION',
                name: 'Documentation',
                description: 'Issues related to documents, NOC, and statements',
                parent_id: null,
                default_queue_id: queueMap['LOAN_SERVICE'],
                is_sensitive: false,
                requires_loan: true,
                is_active: true,
                sort_order: 3,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                code: 'STAFF_BEHAVIOR',
                name: 'Staff Behavior',
                description: 'Complaints about staff behavior and service quality',
                parent_id: null,
                default_queue_id: queueMap['GRO'],
                is_sensitive: true,
                requires_loan: false,
                is_active: true,
                sort_order: 4,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                code: 'GENERAL_INQUIRY',
                name: 'General Inquiry',
                description: 'General questions and information requests',
                parent_id: null,
                default_queue_id: queueMap['GENERAL'],
                is_sensitive: false,
                requires_loan: false,
                is_active: true,
                sort_order: 5,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                code: 'FRAUD_COMPLAINT',
                name: 'Fraud & Unauthorized Activity',
                description: 'Suspected fraud or unauthorized transactions',
                parent_id: null,
                default_queue_id: queueMap['GRO'],
                is_sensitive: true,
                requires_loan: false,
                is_active: true,
                sort_order: 6,
                created_at: now,
                updated_at: now,
            },
        ];

        await queryInterface.bulkInsert('categories', parentCategories);

        // Create a map of parent codes to IDs
        const parentMap = {};
        for (const cat of parentCategories) {
            parentMap[cat.code] = cat.id;
        }

        // Subcategories
        const subCategories = [
            // Loan Related subcategories
            {
                id: uuidv4(),
                code: 'LOAN_DISBURSEMENT_DELAY',
                name: 'Disbursement Delay',
                description: 'Delay in loan disbursement',
                parent_id: parentMap['LOAN_RELATED'],
                default_queue_id: queueMap['LOAN_SERVICE'],
                is_sensitive: false,
                requires_loan: true,
                is_active: true,
                sort_order: 1,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                code: 'LOAN_AMOUNT_DISCREPANCY',
                name: 'Amount Discrepancy',
                description: 'Mismatch in sanctioned vs disbursed amount',
                parent_id: parentMap['LOAN_RELATED'],
                default_queue_id: queueMap['LOAN_SERVICE'],
                is_sensitive: false,
                requires_loan: true,
                is_active: true,
                sort_order: 2,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                code: 'LOAN_INTEREST_RATE',
                name: 'Interest Rate Issue',
                description: 'Issues with interest rate calculation or changes',
                parent_id: parentMap['LOAN_RELATED'],
                default_queue_id: queueMap['LOAN_SERVICE'],
                is_sensitive: false,
                requires_loan: true,
                is_active: true,
                sort_order: 3,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                code: 'LOAN_FORECLOSURE',
                name: 'Foreclosure Request',
                description: 'Early loan closure and settlement queries',
                parent_id: parentMap['LOAN_RELATED'],
                default_queue_id: queueMap['LOAN_SERVICE'],
                is_sensitive: false,
                requires_loan: true,
                is_active: true,
                sort_order: 4,
                created_at: now,
                updated_at: now,
            },

            // EMI & Payment subcategories
            {
                id: uuidv4(),
                code: 'EMI_DEDUCTION_ISSUE',
                name: 'EMI Deduction Issue',
                description: 'Problems with auto-debit or EMI deduction',
                parent_id: parentMap['EMI_PAYMENT'],
                default_queue_id: queueMap['COLLECTION'],
                is_sensitive: false,
                requires_loan: true,
                is_active: true,
                sort_order: 1,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                code: 'EMI_RECEIPT_NOT_RECEIVED',
                name: 'Receipt Not Received',
                description: 'Payment receipt not received',
                parent_id: parentMap['EMI_PAYMENT'],
                default_queue_id: queueMap['COLLECTION'],
                is_sensitive: false,
                requires_loan: true,
                is_active: true,
                sort_order: 2,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                code: 'EMI_OVERCHARGE',
                name: 'Overcharge/Extra Debit',
                description: 'Excess amount debited',
                parent_id: parentMap['EMI_PAYMENT'],
                default_queue_id: queueMap['COLLECTION'],
                is_sensitive: false,
                requires_loan: true,
                is_active: true,
                sort_order: 3,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                code: 'EMI_BOUNCE_CHARGES',
                name: 'Bounce Charges',
                description: 'Issues with bounce charges',
                parent_id: parentMap['EMI_PAYMENT'],
                default_queue_id: queueMap['COLLECTION'],
                is_sensitive: false,
                requires_loan: true,
                is_active: true,
                sort_order: 4,
                created_at: now,
                updated_at: now,
            },

            // Documentation subcategories
            {
                id: uuidv4(),
                code: 'DOC_NOC_REQUEST',
                name: 'NOC Request',
                description: 'Request for No Objection Certificate',
                parent_id: parentMap['DOCUMENTATION'],
                default_queue_id: queueMap['LOAN_SERVICE'],
                is_sensitive: false,
                requires_loan: true,
                is_active: true,
                sort_order: 1,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                code: 'DOC_STATEMENT_REQUEST',
                name: 'Statement Request',
                description: 'Request for loan statement or account summary',
                parent_id: parentMap['DOCUMENTATION'],
                default_queue_id: queueMap['LOAN_SERVICE'],
                is_sensitive: false,
                requires_loan: true,
                is_active: true,
                sort_order: 2,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                code: 'DOC_ORIGINAL_RETURN',
                name: 'Original Document Return',
                description: 'Request to return original documents',
                parent_id: parentMap['DOCUMENTATION'],
                default_queue_id: queueMap['LOAN_SERVICE'],
                is_sensitive: false,
                requires_loan: true,
                is_active: true,
                sort_order: 3,
                created_at: now,
                updated_at: now,
            },

            // Staff Behavior subcategories
            {
                id: uuidv4(),
                code: 'STAFF_RUDE_BEHAVIOR',
                name: 'Rude Behavior',
                description: 'Rude or unprofessional behavior by staff',
                parent_id: parentMap['STAFF_BEHAVIOR'],
                default_queue_id: queueMap['GRO'],
                is_sensitive: true,
                requires_loan: false,
                is_active: true,
                sort_order: 1,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                code: 'STAFF_HARASSMENT',
                name: 'Harassment',
                description: 'Harassment by collection or field staff',
                parent_id: parentMap['STAFF_BEHAVIOR'],
                default_queue_id: queueMap['GRO'],
                is_sensitive: true,
                requires_loan: false,
                is_active: true,
                sort_order: 2,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                code: 'STAFF_WRONG_INFO',
                name: 'Wrong Information',
                description: 'Staff provided incorrect information',
                parent_id: parentMap['STAFF_BEHAVIOR'],
                default_queue_id: queueMap['GRO'],
                is_sensitive: true,
                requires_loan: false,
                is_active: true,
                sort_order: 3,
                created_at: now,
                updated_at: now,
            },

            // Fraud subcategories
            {
                id: uuidv4(),
                code: 'FRAUD_UNAUTHORIZED_LOAN',
                name: 'Unauthorized Loan',
                description: 'Loan taken without customer knowledge',
                parent_id: parentMap['FRAUD_COMPLAINT'],
                default_queue_id: queueMap['GRO'],
                is_sensitive: true,
                requires_loan: false,
                is_active: true,
                sort_order: 1,
                created_at: now,
                updated_at: now,
            },
            {
                id: uuidv4(),
                code: 'FRAUD_IDENTITY_THEFT',
                name: 'Identity Theft',
                description: 'Suspected identity misuse',
                parent_id: parentMap['FRAUD_COMPLAINT'],
                default_queue_id: queueMap['GRO'],
                is_sensitive: true,
                requires_loan: false,
                is_active: true,
                sort_order: 2,
                created_at: now,
                updated_at: now,
            },
        ];

        await queryInterface.bulkInsert('categories', subCategories);
    },

    async down(queryInterface) {
        await queryInterface.bulkDelete('categories', null, {});
    }
};
