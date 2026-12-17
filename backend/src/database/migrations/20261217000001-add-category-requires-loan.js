'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {
        // Add requires_loan column to categories table
        await queryInterface.addColumn('categories', 'requires_loan', {
            type: Sequelize.BOOLEAN,
            allowNull: false,
            defaultValue: true, // Default to true for existing categories (safer default)
        });

        // Update categories that DON'T require loan
        // GENERAL_INQUIRY, STAFF_BEHAVIOR, FRAUD_COMPLAINT and their subcategories
        await queryInterface.sequelize.query(`
            UPDATE categories
            SET requires_loan = false
            WHERE code IN (
                'GENERAL_INQUIRY',
                'STAFF_BEHAVIOR',
                'STAFF_RUDE_BEHAVIOR',
                'STAFF_HARASSMENT',
                'STAFF_WRONG_INFO',
                'FRAUD_COMPLAINT',
                'FRAUD_UNAUTHORIZED_LOAN',
                'FRAUD_IDENTITY_THEFT'
            )
        `);
    },

    async down(queryInterface) {
        await queryInterface.removeColumn('categories', 'requires_loan');
    }
};
