'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        // Add invitation_token column
        await queryInterface.addColumn('users', 'invitation_token', {
            type: Sequelize.STRING(255),
            allowNull: true,
        });

        // Add invitation_expires_at column
        await queryInterface.addColumn('users', 'invitation_expires_at', {
            type: Sequelize.DATE,
            allowNull: true,
        });

        // Add unique index on invitation_token
        await queryInterface.addIndex('users', ['invitation_token'], {
            unique: true,
            where: { deleted_at: null },
            name: 'users_invitation_token_unique',
        });
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.removeIndex('users', 'users_invitation_token_unique');
        await queryInterface.removeColumn('users', 'invitation_expires_at');
        await queryInterface.removeColumn('users', 'invitation_token');
    },
};
