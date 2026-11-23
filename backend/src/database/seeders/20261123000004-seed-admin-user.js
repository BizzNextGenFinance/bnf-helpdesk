'use strict';
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface) {
        const now = new Date();

        // Hash password - Default: Admin@123
        const saltRounds = 10;
        const passwordHash = await bcrypt.hash('Admin@123', saltRounds);

        const adminUser = {
            id: uuidv4(),
            employee_id: 'ADMIN001',
            email: 'admin@bnf.com',
            password_hash: passwordHash,
            first_name: 'System',
            last_name: 'Administrator',
            mobile: null,
            role: 'ADMIN',
            status: 'ACTIVE',
            avatar_url: null,
            last_login_at: null,
            created_at: now,
            updated_at: now,
            deleted_at: null,
        };

        await queryInterface.bulkInsert('users', [adminUser]);

        console.log('\n========================================');
        console.log('Admin user created successfully!');
        console.log('Email: admin@bnf.com');
        console.log('Password: Admin@123');
        console.log('Please change this password after first login.');
        console.log('========================================\n');
    },

    async down(queryInterface) {
        await queryInterface.bulkDelete('users', { email: 'admin@bnf.com' }, {});
    }
};
