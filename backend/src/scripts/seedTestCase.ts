import { sequelize } from '../app/connections/database';
import {
    User,
    Case,
    Conversation,
    Message,
    Category,
    Queue,
    CaseStatus,
    CasePriority,
    ChannelType,
    SenderType,
    MessageType,
    UserRole,
    CaseStatusHistory,
} from '../app/models';
import { v4 as uuidv4 } from 'uuid';

async function seedTestCase() {
    try {
        await sequelize.authenticate();
        console.log('Database connected');

        // Find an admin or agent user to assign the case to
        const assignee = await User.findOne({
            where: { role: [UserRole.ADMIN, UserRole.AGENT] },
            order: [['createdAt', 'ASC']],
        });

        if (!assignee) {
            console.error('No admin or agent user found. Please create a user first.');
            process.exit(1);
        }

        console.log(`Found user: ${assignee.firstName} ${assignee.lastName} (${assignee.email})`);

        // Find or create a category
        let category = await Category.findOne({ where: { isActive: true } });
        if (!category) {
            category = await Category.create({
                code: 'LOAN_INQUIRY',
                name: 'Loan Inquiry',
                description: 'General loan related inquiries',
                isActive: true,
            });
            console.log('Created category: Loan Inquiry');
        }

        // Find or create a queue
        let queue = await Queue.findOne({ where: { isActive: true } });
        if (!queue) {
            queue = await Queue.create({
                code: 'GENERAL',
                name: 'General Support',
                description: 'General customer support queue',
                isActive: true,
            });
            console.log('Created queue: General Support');
        }

        // Generate case number
        const timestamp = Date.now().toString().slice(-6);
        const caseNumber = `BNF-${new Date().getFullYear()}-${timestamp}`;

        // Create a test case
        const testCase = await Case.create({
            caseNumber,
            customerId: 'CUST001',
            customerName: 'Rajesh Kumar',
            customerMobile: '+919876543210',
            customerEmail: 'rajesh.kumar@example.com',
            loanAccountNumber: 'LN2024001234',
            categoryId: category.id,
            priority: CasePriority.MEDIUM,
            channel: ChannelType.WEB_CHAT,
            status: CaseStatus.IN_PROGRESS,
            assignedQueueId: queue.id,
            assignedTo: assignee.id,
            assignedAt: new Date(),
            pickedAt: new Date(),
            isEscalated: false,
            isSensitive: false,
            escalationCount: 0,
            reopenCount: 0,
        });

        console.log(`Created case: ${testCase.caseNumber}`);

        // Create a conversation for this case
        const sessionId = `WEB-${uuidv4().slice(0, 8)}`;
        const conversation = await Conversation.create({
            caseId: testCase.id,
            sessionId,
            channel: ChannelType.WEB_CHAT,
            customerId: 'CUST001',
            customerMobile: '+919876543210',
            customerName: 'Rajesh Kumar',
            isAuthenticated: true,
            authenticatedAt: new Date(),
            isAiHandling: false,
            aiHandoverAt: new Date(),
            handoverReason: 'Customer requested human agent',
            handledBy: assignee.id,
            isActive: true,
            lastMessageAt: new Date(),
        });

        console.log('Created conversation');

        // Create conversation messages
        const messages = [
            {
                conversationId: conversation.id,
                senderType: SenderType.CUSTOMER,
                senderId: null,
                messageType: MessageType.TEXT,
                content: 'Hi, I need help with my loan account.',
                isInternalNote: false,
                createdAt: new Date(Date.now() - 30 * 60 * 1000), // 30 mins ago
            },
            {
                conversationId: conversation.id,
                senderType: SenderType.AI,
                senderId: null,
                messageType: MessageType.TEXT,
                content:
                    "Hello! Welcome to BNF Helpdesk. I'm your AI assistant. How can I help you today with your loan account?",
                isInternalNote: false,
                createdAt: new Date(Date.now() - 29 * 60 * 1000),
            },
            {
                conversationId: conversation.id,
                senderType: SenderType.CUSTOMER,
                senderId: null,
                messageType: MessageType.TEXT,
                content: 'I want to know my EMI due date and the outstanding balance.',
                isInternalNote: false,
                createdAt: new Date(Date.now() - 28 * 60 * 1000),
            },
            {
                conversationId: conversation.id,
                senderType: SenderType.AI,
                senderId: null,
                messageType: MessageType.TEXT,
                content:
                    'I can help you with that. Let me verify your identity first. Could you please provide your registered mobile number?',
                isInternalNote: false,
                createdAt: new Date(Date.now() - 27 * 60 * 1000),
            },
            {
                conversationId: conversation.id,
                senderType: SenderType.CUSTOMER,
                senderId: null,
                messageType: MessageType.TEXT,
                content: 'My number is 9876543210. I would prefer to talk to a human agent.',
                isInternalNote: false,
                createdAt: new Date(Date.now() - 26 * 60 * 1000),
            },
            {
                conversationId: conversation.id,
                senderType: SenderType.SYSTEM,
                senderId: null,
                messageType: MessageType.TEXT,
                content: 'Connecting you to a support agent. Please wait...',
                isInternalNote: false,
                createdAt: new Date(Date.now() - 25 * 60 * 1000),
            },
            {
                conversationId: conversation.id,
                senderType: SenderType.AGENT,
                senderId: assignee.id,
                messageType: MessageType.TEXT,
                content: `Hello Rajesh! This is ${assignee.firstName} from BNF Support. I see you need information about your loan account. Let me pull up your details.`,
                isInternalNote: false,
                createdAt: new Date(Date.now() - 20 * 60 * 1000),
            },
            {
                conversationId: conversation.id,
                senderType: SenderType.AGENT,
                senderId: assignee.id,
                messageType: MessageType.TEXT,
                content:
                    'I found your account LN2024001234. Your next EMI of ₹15,500 is due on December 5th, 2026. Your current outstanding balance is ₹4,25,000.',
                isInternalNote: false,
                createdAt: new Date(Date.now() - 18 * 60 * 1000),
            },
            {
                conversationId: conversation.id,
                senderType: SenderType.CUSTOMER,
                senderId: null,
                messageType: MessageType.TEXT,
                content: 'Thank you! Can I prepay some amount to reduce my EMI burden?',
                isInternalNote: false,
                createdAt: new Date(Date.now() - 15 * 60 * 1000),
            },
            {
                conversationId: conversation.id,
                senderType: SenderType.AGENT,
                senderId: assignee.id,
                messageType: MessageType.TEXT,
                content:
                    'Yes, absolutely! You have two options:\n\n1. **Part Prepayment** - Pay any amount above ₹10,000 to reduce your outstanding principal\n2. **Full Foreclosure** - Pay the entire outstanding amount to close the loan\n\nWould you like me to calculate the prepayment details for you?',
                isInternalNote: false,
                createdAt: new Date(Date.now() - 10 * 60 * 1000),
            },
            {
                conversationId: conversation.id,
                senderType: SenderType.AGENT,
                senderId: assignee.id,
                messageType: MessageType.TEXT,
                content:
                    '[Internal Note] Customer seems interested in prepayment. May need to escalate to loan operations team if they proceed.',
                isInternalNote: true,
                createdAt: new Date(Date.now() - 9 * 60 * 1000),
            },
            {
                conversationId: conversation.id,
                senderType: SenderType.CUSTOMER,
                senderId: null,
                messageType: MessageType.TEXT,
                content: 'Yes please, I want to prepay ₹50,000. What will be my new EMI?',
                isInternalNote: false,
                createdAt: new Date(Date.now() - 5 * 60 * 1000),
            },
        ];

        await Message.bulkCreate(messages);
        console.log(`Created ${messages.length} messages`);

        // Create case status history
        const historyEntries = [
            {
                caseId: testCase.id,
                fromStatus: null,
                toStatus: CaseStatus.NEW,
                changedBy: null,
                isSystem: true,
                reason: 'Case created from web chat',
                createdAt: new Date(Date.now() - 30 * 60 * 1000),
            },
            {
                caseId: testCase.id,
                fromStatus: CaseStatus.NEW,
                toStatus: CaseStatus.ASSIGNED,
                changedBy: assignee.id,
                isSystem: false,
                reason: 'Case assigned to agent',
                createdAt: new Date(Date.now() - 24 * 60 * 1000),
            },
            {
                caseId: testCase.id,
                fromStatus: CaseStatus.ASSIGNED,
                toStatus: CaseStatus.IN_PROGRESS,
                changedBy: assignee.id,
                isSystem: false,
                reason: 'Agent started working on the case',
                createdAt: new Date(Date.now() - 20 * 60 * 1000),
            },
        ];

        await CaseStatusHistory.bulkCreate(historyEntries);
        console.log(`Created ${historyEntries.length} history entries`);

        console.log('\n✅ Test case seeded successfully!');
        console.log(`\nCase Number: ${testCase.caseNumber}`);
        console.log(`Assigned to: ${assignee.firstName} ${assignee.lastName} (${assignee.email})`);
        console.log(`Customer: Rajesh Kumar (+919876543210)`);
        console.log(`Status: IN_PROGRESS`);
        console.log(`Messages: ${messages.length} (including 1 internal note)`);

        process.exit(0);
    } catch (error) {
        console.error('Error seeding test case:', error);
        process.exit(1);
    }
}

seedTestCase();
