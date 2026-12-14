import { Sequelize } from 'sequelize';

const sequelize = new Sequelize('bnf_helpdesk', 'postgres', 'Bnfl12348888', {
    host: 'bnf-helpdesk-db.cj486e0ciut0.ap-south-1.rds.amazonaws.com',
    dialect: 'postgres',
    dialectOptions: { ssl: { require: true, rejectUnauthorized: false } },
    logging: false,
});

async function main() {
    try {
        // First, get column names
        const [cols] = await sequelize.query(`
            SELECT column_name FROM information_schema.columns
            WHERE table_name = 'users' AND column_name LIKE '%token%' OR column_name LIKE '%reset%'
        `);
        console.log('Token-related columns:', cols);

        const [users] = await sequelize.query(`
            SELECT id, email, invitation_token, created_at
            FROM users
            ORDER BY created_at DESC
            LIMIT 10
        `);

        console.log('Recent users:');
        for (const user of users as any[]) {
            console.log(`- ${user.email}: token=${user.invitation_token || 'none'}`);
        }
    } catch (err) {
        console.error('Error:', err);
    } finally {
        await sequelize.close();
    }
}

main();
