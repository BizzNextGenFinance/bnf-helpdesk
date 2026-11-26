'use strict';

module.exports = {
    async up(queryInterface) {
        // Migrate existing SUPERVISOR users to GRO role
        await queryInterface.sequelize.query(
            `UPDATE users SET role = 'GRO' WHERE role = 'SUPERVISOR'`
        );
        // Recreate enum without SUPERVISOR
        await queryInterface.sequelize.query(`
            ALTER TYPE user_role RENAME TO user_role_old;
            CREATE TYPE user_role AS ENUM ('CUSTOMER', 'AGENT', 'GRO', 'ADMIN');
            ALTER TABLE users ALTER COLUMN role TYPE user_role USING role::text::user_role;
            DROP TYPE user_role_old;
        `);
    },

    async down(queryInterface) {
        await queryInterface.sequelize.query(`
            ALTER TYPE user_role RENAME TO user_role_old;
            CREATE TYPE user_role AS ENUM ('CUSTOMER', 'AGENT', 'SUPERVISOR', 'GRO', 'ADMIN');
            ALTER TABLE users ALTER COLUMN role TYPE user_role USING role::text::user_role;
            DROP TYPE user_role_old;
        `);
    },
};
