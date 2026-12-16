'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        // Add deleted_at column (required for soft delete queries in model)
        await queryInterface.addColumn('attachments', 'deleted_at', {
            type: Sequelize.DATE,
            allowNull: true,
        });
    },

    async down(queryInterface) {
        await queryInterface.removeColumn('attachments', 'deleted_at');
    },
};
