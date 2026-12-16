'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        // Allow null for password_hash to support invitation flow
        // Users with PENDING_INVITATION status don't have a password yet
        await queryInterface.changeColumn('users', 'password_hash', {
            type: Sequelize.STRING(255),
            allowNull: true,
        });
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.changeColumn('users', 'password_hash', {
            type: Sequelize.STRING(255),
            allowNull: false,
        });
    },
};
