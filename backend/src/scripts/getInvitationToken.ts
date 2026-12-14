/**
 * Get invitation tokens for pending users
 * Run: npx ts-node src/scripts/getInvitationToken.ts
 */

import { sequelize } from '../app/connections/database';

async function main() {
    try {
        await sequelize.authenticate();

        const [results] = await sequelize.query(`
            SELECT email, invitation_token, first_name, last_name
            FROM users
            WHERE status = 'PENDING_INVITATION'
        `);

        if ((results as any[]).length === 0) {
            console.log('\nNo pending invitations found.\n');
        } else {
            console.log('\n=== Pending Invitations ===\n');
            (results as any[]).forEach((user: any) => {
                console.log(`Name: ${user.first_name} ${user.last_name}`);
                console.log(`Email: ${user.email}`);
                console.log(`Token: ${user.invitation_token}`);
                console.log(
                    `URL: http://localhost:5173/set-password?token=${user.invitation_token}`
                );
                console.log('---');
            });
        }

        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
}

main();
