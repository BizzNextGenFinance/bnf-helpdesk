import {
    AIService,
    AIContext,
    AIHealthStatus,
    AIResponseResult,
    AgentSuggestion,
    AgentSuggestionResult,
    CategorySuggestionResult,
    CustomerIntent,
    IntentClassificationResult,
    KnowledgeBaseResult,
    Sentiment,
    SentimentResult,
    UrgencyLevel,
    ConversationSummaryInput,
    ConversationSummaryResult,
    ResolutionSuggestionsInput,
    ResolutionSuggestionsResult,
} from '../types/ai';
import logger from '../common/logger';

const INTENT_KEYWORDS: Record<CustomerIntent, string[]> = {
    [CustomerIntent.LOAN_STATUS]: ['loan', 'status', 'approval', 'sanctioned', 'disbursement'],
    [CustomerIntent.EMI_STATUS]: ['emi', 'installment', 'payment due', 'next emi', 'emi date'],
    [CustomerIntent.PAYMENT_ISSUE]: [
        'payment',
        'failed',
        'not received',
        'bounce',
        'declined',
        'deducted',
    ],
    [CustomerIntent.COMPLAINT]: ['complaint', 'issue', 'problem', 'not working', 'wrong', 'error'],
    [CustomerIntent.IMPLICIT_COMPLAINT]: [
        'frustrated',
        'angry',
        'bakwas',
        'galat',
        'cheated',
        'fraud',
        'harassment',
        'unfair',
        'pathetic',
        'worst',
        'double charge',
        'duplicate',
        'overcharged',
        'do baar cut',
        'paisa kata',
    ],
    [CustomerIntent.ESCALATION_REQUEST]: [
        'escalate',
        'manager',
        'senior',
        'higher authority',
        'gro',
    ],
    [CustomerIntent.HUMAN_HANDOVER]: ['human', 'agent', 'person', 'talk to someone', 'real person'],
    [CustomerIntent.GENERAL_QUERY]: ['how', 'what', 'when', 'where', 'help', 'information'],
    [CustomerIntent.UNKNOWN]: [],
};

const NEGATIVE_KEYWORDS = [
    'angry',
    'frustrated',
    'terrible',
    'worst',
    'pathetic',
    'useless',
    'hate',
    'disappointed',
];
const ANGRY_KEYWORDS = [
    'legal',
    'lawyer',
    'court',
    'consumer forum',
    'rbi',
    'complaint',
    'cheat',
    'fraud',
    'scam',
];
const POSITIVE_KEYWORDS = [
    'thank',
    'great',
    'excellent',
    'helpful',
    'appreciate',
    'good',
    'satisfied',
];

const MOCK_KB_ARTICLES: KnowledgeBaseResult[] = [
    {
        id: 'kb-001',
        title: 'How to check loan status',
        content:
            'You can check your loan status by logging into the BNF mobile app or by calling our customer service helpline.',
        relevanceScore: 0.95,
        category: 'Loan',
    },
    {
        id: 'kb-002',
        title: 'EMI payment methods',
        content:
            'EMI can be paid through NACH mandate, UPI, net banking, or visiting our branch. Auto-debit is recommended for hassle-free payments.',
        relevanceScore: 0.9,
        category: 'Payments',
    },
    {
        id: 'kb-003',
        title: 'Foreclosure process',
        content:
            'To foreclose your loan, please visit the nearest branch with your loan documents. Foreclosure charges may apply as per terms.',
        relevanceScore: 0.85,
        category: 'Loan',
    },
    {
        id: 'kb-004',
        title: 'Document requirements for loan',
        content:
            'Required documents: PAN card, Aadhar card, 6 months bank statement, ITR for 2 years, business proof for MSME loans.',
        relevanceScore: 0.8,
        category: 'Documentation',
    },
    {
        id: 'kb-005',
        title: 'Interest rate information',
        content:
            'Interest rates vary based on loan type and credit profile. Current rates: 12-18% for business loans, 10-14% for secured loans.',
        relevanceScore: 0.75,
        category: 'Interest',
    },
];

const MOCK_CATEGORIES = [
    { categoryId: 'cat-loan', categoryName: 'Loan Related' },
    { categoryId: 'cat-emi', categoryName: 'EMI & Payments' },
    { categoryId: 'cat-complaint', categoryName: 'Complaints' },
    { categoryId: 'cat-general', categoryName: 'General Query' },
    { categoryId: 'cat-docs', categoryName: 'Documentation' },
];

const AGENT_SUGGESTIONS = {
    greeting: [
        'Hello! Thank you for reaching out to BNF Helpdesk. How may I assist you today?',
        'Good day! I appreciate you contacting us. Let me help you with your query.',
    ],
    response: [
        'I understand your concern. Let me check the details and get back to you.',
        'Thank you for providing the details. I am looking into this for you.',
        'I can see your account details. Let me explain the current status.',
    ],
    closing: [
        'Is there anything else I can help you with today?',
        'Thank you for your patience. Please feel free to reach out if you need any further assistance.',
        'Your case has been updated. You will receive a confirmation shortly.',
    ],
    escalation: [
        'I understand this is urgent. Let me escalate this to our senior team for immediate attention.',
        'I will raise this with the concerned department and ensure you receive a response within 24 hours.',
    ],
};

class MockAIService implements AIService {
    private simulateLatency(): Promise<void> {
        const latency = Math.random() * 200 + 50;
        return new Promise((resolve) => setTimeout(resolve, latency));
    }

    async classifyIntent(message: string): Promise<IntentClassificationResult> {
        await this.simulateLatency();
        logger.debug({ message }, 'MockAIService: classifying intent');

        const lowerMessage = message.toLowerCase();
        let detectedIntent = CustomerIntent.UNKNOWN;
        let maxMatches = 0;

        for (const [intent, keywords] of Object.entries(INTENT_KEYWORDS)) {
            const matches = keywords.filter((kw) => lowerMessage.includes(kw)).length;
            if (matches > maxMatches) {
                maxMatches = matches;
                detectedIntent = intent as CustomerIntent;
            }
        }

        if (detectedIntent === CustomerIntent.UNKNOWN) {
            detectedIntent = CustomerIntent.GENERAL_QUERY;
        }

        const confidence = maxMatches > 0 ? Math.min(0.5 + maxMatches * 0.15, 0.95) : 0.6;

        const entities = this.extractEntities(message);

        return {
            intent: detectedIntent,
            confidence,
            entities,
        };
    }

    async generateResponse(context: AIContext): Promise<AIResponseResult> {
        await this.simulateLatency();
        logger.debug({ customerName: context.customerName }, 'MockAIService: generating response');

        const intentResult = await this.classifyIntent(context.message);
        const kbResults = await this.searchKnowledgeBase(context.message, 2);

        let response = '';
        let requiresHumanReview = false;
        const suggestedActions: string[] = [];

        switch (intentResult.intent) {
            case CustomerIntent.LOAN_STATUS:
                response = `Dear ${context.customerName}, I can help you with your loan status. `;
                if (context.loanDetails) {
                    response += `Your loan ${context.loanDetails.loanNumber} is currently ${context.loanDetails.status}. `;
                    response += `Outstanding amount: ₹${context.loanDetails.outstandingAmount.toLocaleString('en-IN')}.`;
                } else {
                    response += 'Please provide your loan account number to check the status.';
                    suggestedActions.push('REQUEST_LOAN_NUMBER');
                }
                break;

            case CustomerIntent.EMI_STATUS:
                response = `Dear ${context.customerName}, `;
                if (context.loanDetails) {
                    response += `Your next EMI of ₹${context.loanDetails.emiAmount.toLocaleString('en-IN')} `;
                    response += context.loanDetails.nextEmiDate
                        ? `is due on ${new Date(context.loanDetails.nextEmiDate).toLocaleDateString('en-IN')}.`
                        : 'is scheduled as per your repayment plan.';
                } else {
                    response +=
                        'I can help you with EMI details. Please share your loan account number.';
                    suggestedActions.push('REQUEST_LOAN_NUMBER');
                }
                break;

            case CustomerIntent.PAYMENT_ISSUE:
                response = `Dear ${context.customerName}, I understand you're facing a payment issue. `;
                response += 'Our team will investigate this immediately. ';
                response +=
                    'Could you please share the transaction reference number or the date of payment?';
                suggestedActions.push('REQUEST_TRANSACTION_DETAILS');
                requiresHumanReview = true;
                break;

            case CustomerIntent.COMPLAINT:
            case CustomerIntent.IMPLICIT_COMPLAINT:
                response = `Dear ${context.customerName}, I apologize for any inconvenience caused. `;
                response += 'Your complaint has been noted and will be addressed on priority. ';
                response += 'A service representative will contact you within 24 hours.';
                suggestedActions.push('CREATE_COMPLAINT_CASE');
                requiresHumanReview = true;
                break;

            case CustomerIntent.ESCALATION_REQUEST:
            case CustomerIntent.HUMAN_HANDOVER:
                response = `Dear ${context.customerName}, I understand you would like to speak with a human agent. `;
                response += 'I am transferring your case to our customer service team. ';
                response += 'Please wait while we connect you.';
                suggestedActions.push('HANDOVER_TO_AGENT');
                requiresHumanReview = true;
                break;

            default:
                if (kbResults.length > 0) {
                    response = `Dear ${context.customerName}, based on your query, here's what I found:\n\n`;
                    response += kbResults[0].content;
                } else {
                    response = `Dear ${context.customerName}, thank you for your query. `;
                    response += 'Could you please provide more details so I can assist you better?';
                }
        }

        const confidence = intentResult.confidence * 0.9;

        return {
            response,
            confidence,
            sources: kbResults.map((kb) => kb.id),
            requiresHumanReview: requiresHumanReview || confidence < 0.5,
            suggestedActions,
        };
    }

    async suggestCategory(message: string): Promise<CategorySuggestionResult> {
        await this.simulateLatency();
        logger.debug({ message }, 'MockAIService: suggesting category');

        const intentResult = await this.classifyIntent(message);
        let primaryCategory = MOCK_CATEGORIES[3];
        const alternates: CategorySuggestionResult['alternateCategories'] = [];

        switch (intentResult.intent) {
            case CustomerIntent.LOAN_STATUS:
                primaryCategory = MOCK_CATEGORIES[0];
                alternates.push({ ...MOCK_CATEGORIES[3], confidence: 0.3 });
                break;
            case CustomerIntent.EMI_STATUS:
            case CustomerIntent.PAYMENT_ISSUE:
                primaryCategory = MOCK_CATEGORIES[1];
                alternates.push({ ...MOCK_CATEGORIES[0], confidence: 0.4 });
                break;
            case CustomerIntent.COMPLAINT:
            case CustomerIntent.ESCALATION_REQUEST:
                primaryCategory = MOCK_CATEGORIES[2];
                alternates.push({ ...MOCK_CATEGORIES[3], confidence: 0.3 });
                break;
            default:
                primaryCategory = MOCK_CATEGORIES[3];
                alternates.push({ ...MOCK_CATEGORIES[0], confidence: 0.2 });
        }

        return {
            categoryId: primaryCategory.categoryId,
            categoryName: primaryCategory.categoryName,
            confidence: intentResult.confidence,
            alternateCategories: alternates.map((cat) => ({
                categoryId: cat.categoryId,
                categoryName: cat.categoryName,
                confidence: cat.confidence ?? 0.3,
            })),
        };
    }

    async analyzeSentiment(message: string): Promise<SentimentResult> {
        await this.simulateLatency();
        logger.debug({ message }, 'MockAIService: analyzing sentiment');

        const lowerMessage = message.toLowerCase();

        const negativeCount = NEGATIVE_KEYWORDS.filter((w) => lowerMessage.includes(w)).length;
        const angryCount = ANGRY_KEYWORDS.filter((w) => lowerMessage.includes(w)).length;
        const positiveCount = POSITIVE_KEYWORDS.filter((w) => lowerMessage.includes(w)).length;

        let sentiment: Sentiment;
        let score: number;
        let urgencyLevel: UrgencyLevel;

        if (angryCount >= 2) {
            sentiment = Sentiment.ANGRY;
            score = -0.9;
            urgencyLevel = UrgencyLevel.CRITICAL;
        } else if (negativeCount >= 2 || angryCount >= 1) {
            sentiment = Sentiment.NEGATIVE;
            score = -0.6;
            urgencyLevel = UrgencyLevel.HIGH;
        } else if (positiveCount >= 2) {
            sentiment = Sentiment.POSITIVE;
            score = 0.7;
            urgencyLevel = UrgencyLevel.LOW;
        } else {
            sentiment = Sentiment.NEUTRAL;
            score = 0.0;
            urgencyLevel = UrgencyLevel.MEDIUM;
        }

        const keywords = [
            ...NEGATIVE_KEYWORDS.filter((w) => lowerMessage.includes(w)),
            ...ANGRY_KEYWORDS.filter((w) => lowerMessage.includes(w)),
            ...POSITIVE_KEYWORDS.filter((w) => lowerMessage.includes(w)),
        ];

        return {
            sentiment,
            score,
            urgencyLevel,
            keywords: keywords.length > 0 ? keywords : undefined,
        };
    }

    async suggestAgentResponse(caseId: string, context: string): Promise<AgentSuggestionResult> {
        await this.simulateLatency();
        logger.debug({ caseId }, 'MockAIService: suggesting agent response');

        const suggestions: AgentSuggestion[] = [
            {
                id: `sug-${Date.now()}-1`,
                text: AGENT_SUGGESTIONS.greeting[
                    Math.floor(Math.random() * AGENT_SUGGESTIONS.greeting.length)
                ],
                confidence: 0.85,
                category: 'greeting',
            },
            {
                id: `sug-${Date.now()}-2`,
                text: AGENT_SUGGESTIONS.response[
                    Math.floor(Math.random() * AGENT_SUGGESTIONS.response.length)
                ],
                confidence: 0.8,
                category: 'response',
            },
            {
                id: `sug-${Date.now()}-3`,
                text: AGENT_SUGGESTIONS.closing[
                    Math.floor(Math.random() * AGENT_SUGGESTIONS.closing.length)
                ],
                confidence: 0.75,
                category: 'closing',
            },
        ];

        const sentimentResult = await this.analyzeSentiment(context);
        if (
            sentimentResult.sentiment === Sentiment.ANGRY ||
            sentimentResult.sentiment === Sentiment.NEGATIVE
        ) {
            suggestions.push({
                id: `sug-${Date.now()}-4`,
                text: AGENT_SUGGESTIONS.escalation[
                    Math.floor(Math.random() * AGENT_SUGGESTIONS.escalation.length)
                ],
                confidence: 0.9,
                category: 'escalation',
            });
        }

        return { suggestions };
    }

    async searchKnowledgeBase(query: string, limit: number = 5): Promise<KnowledgeBaseResult[]> {
        await this.simulateLatency();
        logger.debug({ query, limit }, 'MockAIService: searching knowledge base');

        const lowerQuery = query.toLowerCase();
        const results = MOCK_KB_ARTICLES.filter((article) => {
            const titleMatch = article.title.toLowerCase().includes(lowerQuery);
            const contentMatch = article.content.toLowerCase().includes(lowerQuery);
            const categoryMatch = article.category.toLowerCase().includes(lowerQuery);
            return titleMatch || contentMatch || categoryMatch;
        });

        if (results.length === 0) {
            return MOCK_KB_ARTICLES.slice(0, Math.min(limit, 2)).map((article) => ({
                ...article,
                relevanceScore: 0.5,
            }));
        }

        return results.slice(0, limit);
    }

    async checkHealth(): Promise<AIHealthStatus> {
        await this.simulateLatency();

        return {
            status: 'healthy',
            latencyMs: Math.floor(Math.random() * 100 + 20),
            lastChecked: new Date(),
            services: {
                llm: true,
                knowledgeBase: true,
                intentClassifier: true,
            },
        };
    }

    async summarizeConversation(
        input: ConversationSummaryInput
    ): Promise<ConversationSummaryResult> {
        await this.simulateLatency();
        logger.debug(
            { messageCount: input.messages.length },
            'MockAIService: summarizing conversation'
        );

        const customerMessages = input.messages.filter((m) => m.role === 'user');
        const firstMessage = customerMessages[0]?.content || 'No customer message found';

        const sentiment = await this.analyzeSentiment(firstMessage);
        let customerSentiment = 'NEUTRAL';
        if (sentiment.sentiment === Sentiment.ANGRY) customerSentiment = 'ANGRY';
        else if (sentiment.sentiment === Sentiment.NEGATIVE) customerSentiment = 'NEGATIVE';
        else if (sentiment.sentiment === Sentiment.POSITIVE) customerSentiment = 'POSITIVE';

        const summary = `Customer ${input.customerName || 'initiated conversation'} ${input.caseNumber ? `for case ${input.caseNumber}` : ''}. Initial query: "${firstMessage.substring(0, 150)}${firstMessage.length > 150 ? '...' : ''}"`;

        return {
            summary,
            keyIssues: ['Customer inquiry requires agent attention'],
            customerSentiment,
            recommendedActions: ['Review conversation history', 'Respond to customer query'],
        };
    }

    async getResolutionSuggestions(
        input: ResolutionSuggestionsInput
    ): Promise<ResolutionSuggestionsResult> {
        await this.simulateLatency();
        logger.debug({ caseId: input.caseId }, 'MockAIService: generating resolution suggestions');

        // If we have similar cases, use the first one as reference
        if (input.similarCases && input.similarCases.length > 0) {
            const similarCase = input.similarCases[0];
            return {
                suggestedRootCause: similarCase.rootCause,
                rootCauseConfidence: 0.85,
                suggestedAction: similarCase.actionTaken,
                suggestedResolution: `Based on similar case ${similarCase.caseNumber}, we have identified the issue and taken appropriate action to resolve your concern.`,
                reasoning: `Suggested based on similar resolved case ${similarCase.caseNumber} with matching category.`,
                similarCaseReference: similarCase.caseNumber,
            };
        }

        // Default mock suggestions based on category
        const categoryLower = (input.category || '').toLowerCase();

        if (categoryLower.includes('payment') || categoryLower.includes('emi')) {
            return {
                suggestedRootCause: 'Payment reconciliation delay between bank and system',
                rootCauseConfidence: 0.75,
                suggestedAction:
                    'Verify payment status in banking system, initiate reconciliation if needed, process refund if duplicate payment detected',
                suggestedResolution:
                    'We have verified your payment and updated our records. The discrepancy has been resolved.',
                reasoning: 'Based on category and common payment-related issues',
            };
        }

        if (categoryLower.includes('loan') || categoryLower.includes('account')) {
            return {
                suggestedRootCause: 'Documentation or system update pending',
                rootCauseConfidence: 0.7,
                suggestedAction:
                    'Review loan documentation, verify system records, update customer information as needed',
                suggestedResolution:
                    'We have reviewed your loan account and addressed the concern. Your records have been updated.',
                reasoning: 'Based on category and common loan account issues',
            };
        }

        return {
            suggestedRootCause: 'Customer service process gap',
            rootCauseConfidence: 0.6,
            suggestedAction:
                'Investigate customer query, coordinate with relevant team, provide resolution',
            suggestedResolution:
                'We have reviewed your concern and taken necessary action to resolve it.',
            reasoning: 'Generic suggestion - manual review recommended for accurate resolution',
        };
    }

    private extractEntities(
        message: string
    ): Array<{ type: string; value: string; confidence: number }> {
        const entities: Array<{ type: string; value: string; confidence: number }> = [];

        const loanNumberMatch = message.match(/\b(LN|LOAN)?[\s-]?(\d{10,15})\b/i);
        if (loanNumberMatch) {
            entities.push({
                type: 'loan_number',
                value: loanNumberMatch[0],
                confidence: 0.9,
            });
        }

        const amountMatch = message.match(/(?:rs\.?|inr|₹)\s*(\d{1,3}(?:,?\d{3})*(?:\.\d{2})?)/gi);
        if (amountMatch) {
            entities.push({
                type: 'amount',
                value: amountMatch[0],
                confidence: 0.85,
            });
        }

        const dateMatch = message.match(/\b(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})\b/);
        if (dateMatch) {
            entities.push({
                type: 'date',
                value: dateMatch[0],
                confidence: 0.8,
            });
        }

        return entities;
    }
}

export const mockAIService = new MockAIService();
