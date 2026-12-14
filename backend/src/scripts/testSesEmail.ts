import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses';
import dotenv from 'dotenv';
dotenv.config();

async function testSes() {
    const client = new SESClient({
        region: process.env.AWS_SES_REGION || 'ap-south-1',
        credentials: {
            accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
            secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
            sessionToken: process.env.AWS_SESSION_TOKEN,
        },
    });

    const command = new SendEmailCommand({
        Source: process.env.AWS_SES_FROM_EMAIL,
        Destination: {
            ToAddresses: ['arpit.shah@bnfl.in'],
        },
        Message: {
            Subject: { Data: 'Test Email from BNF Helpdesk' },
            Body: {
                Text: {
                    Data: 'This is a test email from AWS SES. If you receive this, SES is working!',
                },
            },
        },
    });

    try {
        const result = await client.send(command);
        console.log('✅ Email sent successfully!');
        console.log('Message ID:', result.MessageId);
    } catch (error) {
        console.error('❌ Failed to send email:', error);
    }
}

testSes();
