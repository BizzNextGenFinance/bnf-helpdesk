'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        // Add s3_bucket column
        await queryInterface.addColumn('attachments', 's3_bucket', {
            type: Sequelize.STRING(100),
            allowNull: true,
        });

        // Add s3_key column
        await queryInterface.addColumn('attachments', 's3_key', {
            type: Sequelize.STRING(500),
            allowNull: true,
        });

        // Add source_channel column
        await queryInterface.addColumn('attachments', 'source_channel', {
            type: Sequelize.STRING(50),
            allowNull: false,
            defaultValue: 'EMPLOYEE_PORTAL',
        });

        // Add uploaded_by_type column
        await queryInterface.addColumn('attachments', 'uploaded_by_type', {
            type: Sequelize.STRING(20),
            allowNull: false,
            defaultValue: 'AGENT',
        });
    },

    async down(queryInterface) {
        await queryInterface.removeColumn('attachments', 's3_bucket');
        await queryInterface.removeColumn('attachments', 's3_key');
        await queryInterface.removeColumn('attachments', 'source_channel');
        await queryInterface.removeColumn('attachments', 'uploaded_by_type');
    },
};
