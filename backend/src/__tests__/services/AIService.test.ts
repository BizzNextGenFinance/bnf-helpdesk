/* eslint-disable @typescript-eslint/no-explicit-any */

import { mockAIService } from '../../app/services/MockAIService';
import { CustomerIntent, Sentiment, UrgencyLevel, AIContext } from '../../app/types/ai';

describe('MockAIService', () => {
    describe('classifyIntent', () => {
        it('should classify loan status intent correctly', async () => {
            const result = await mockAIService.classifyIntent('What is my loan status?');

            expect(result.intent).toBe(CustomerIntent.LOAN_STATUS);
            expect(result.confidence).toBeGreaterThan(0.5);
        });

        it('should classify EMI status intent correctly', async () => {
            const result = await mockAIService.classifyIntent('When is my next EMI due?');

            expect(result.intent).toBe(CustomerIntent.EMI_STATUS);
            expect(result.confidence).toBeGreaterThan(0.5);
        });

        it('should classify payment issue intent correctly', async () => {
            const result = await mockAIService.classifyIntent(
                'My payment failed and amount was deducted'
            );

            expect(result.intent).toBe(CustomerIntent.PAYMENT_ISSUE);
            expect(result.confidence).toBeGreaterThan(0.5);
        });

        it('should classify complaint intent correctly', async () => {
            const result = await mockAIService.classifyIntent(
                'I want to register a complaint about wrong charges'
            );

            expect(result.intent).toBe(CustomerIntent.COMPLAINT);
            expect(result.confidence).toBeGreaterThan(0.5);
        });

        it('should classify escalation request correctly', async () => {
            const result = await mockAIService.classifyIntent('I want to speak with a manager');

            expect(result.intent).toBe(CustomerIntent.ESCALATION_REQUEST);
            expect(result.confidence).toBeGreaterThan(0.5);
        });

        it('should classify human handover request correctly', async () => {
            const result = await mockAIService.classifyIntent('I want to talk to a real person');

            expect(result.intent).toBe(CustomerIntent.HUMAN_HANDOVER);
            expect(result.confidence).toBeGreaterThan(0.5);
        });

        it('should return general query for unknown intents', async () => {
            const result = await mockAIService.classifyIntent('Hello there');

            expect(result.intent).toBe(CustomerIntent.GENERAL_QUERY);
        });

        it('should extract loan number entity', async () => {
            const result = await mockAIService.classifyIntent('Check status for loan LN1234567890');

            expect(result.entities).toBeDefined();
            expect(result.entities?.some((e) => e.type === 'loan_number')).toBe(true);
        });

        it('should extract amount entity', async () => {
            const result = await mockAIService.classifyIntent('I paid Rs. 50,000 yesterday');

            expect(result.entities).toBeDefined();
            expect(result.entities?.some((e) => e.type === 'amount')).toBe(true);
        });
    });

    describe('generateResponse', () => {
        const baseContext: AIContext = {
            sessionId: 'test-session-123',
            conversationId: 'test-conv-123',
            isAuthenticated: false,
            customerName: 'John Doe',
            message: 'What is my loan status?',
            channel: 'WEB_CHAT',
        };

        it('should generate response with high confidence for loan status query with details', async () => {
            const context: AIContext = {
                ...baseContext,
                loanDetails: {
                    loanId: 'loan-123',
                    loanNumber: 'LN1234567890',
                    productType: 'Business Loan',
                    principalAmount: 500000,
                    outstandingAmount: 350000,
                    emiAmount: 15000,
                    nextEmiDate: new Date('2026-12-15'),
                    status: 'Active',
                },
            };

            const result = await mockAIService.generateResponse(context);

            expect(result.response).toContain('John Doe');
            expect(result.response).toContain('LN1234567890');
            expect(result.confidence).toBeGreaterThan(0);
            expect(result.requiresHumanReview).toBe(false);
        });

        it('should return helpful response for unclear messages using KB fallback', async () => {
            const context: AIContext = {
                ...baseContext,
                message: 'xyz abc unclear message',
            };

            const result = await mockAIService.generateResponse(context);

            expect(result.response).toContain('John Doe');
            expect(result.confidence).toBeGreaterThan(0);
            expect(result.sources).toBeDefined();
        });

        it('should require human review for complaint intent', async () => {
            const context: AIContext = {
                ...baseContext,
                message: 'I want to register a complaint about wrong charges',
            };

            const result = await mockAIService.generateResponse(context);

            expect(result.requiresHumanReview).toBe(true);
        });

        it('should suggest handover action for human handover request', async () => {
            const context: AIContext = {
                ...baseContext,
                message: 'I want to talk to a human agent',
            };

            const result = await mockAIService.generateResponse(context);

            expect(result.suggestedActions).toContain('HANDOVER_TO_AGENT');
            expect(result.requiresHumanReview).toBe(true);
        });

        it('should include sources from knowledge base', async () => {
            const context: AIContext = {
                ...baseContext,
                message: 'How can I check my loan status?',
            };

            const result = await mockAIService.generateResponse(context);

            expect(result.sources).toBeDefined();
        });
    });

    describe('suggestCategory', () => {
        it('should suggest loan category for loan-related message', async () => {
            const result = await mockAIService.suggestCategory('What is my loan status?');

            expect(result.categoryName).toBeDefined();
            expect(result.confidence).toBeGreaterThan(0.5);
        });

        it('should suggest EMI category for payment-related message', async () => {
            const result = await mockAIService.suggestCategory('My EMI payment failed');

            expect(result.categoryName).toBeDefined();
            expect(result.confidence).toBeGreaterThan(0.5);
        });

        it('should include alternate categories', async () => {
            const result = await mockAIService.suggestCategory(
                'I have a complaint about my loan EMI'
            );

            expect(result.alternateCategories).toBeDefined();
            expect(result.alternateCategories?.length).toBeGreaterThan(0);
        });
    });

    describe('analyzeSentiment', () => {
        it('should detect positive sentiment', async () => {
            const result = await mockAIService.analyzeSentiment(
                'Thank you so much for your great help!'
            );

            expect(result.sentiment).toBe(Sentiment.POSITIVE);
            expect(result.score).toBeGreaterThan(0);
            expect(result.urgencyLevel).toBe(UrgencyLevel.LOW);
        });

        it('should detect neutral sentiment', async () => {
            const result = await mockAIService.analyzeSentiment('What is my loan status?');

            expect(result.sentiment).toBe(Sentiment.NEUTRAL);
        });

        it('should detect negative sentiment', async () => {
            const result = await mockAIService.analyzeSentiment(
                'I am very frustrated with your terrible service'
            );

            expect(result.sentiment).toBe(Sentiment.NEGATIVE);
            expect(result.score).toBeLessThan(0);
            expect(result.urgencyLevel).toBe(UrgencyLevel.HIGH);
        });

        it('should detect angry sentiment with legal keywords', async () => {
            const result = await mockAIService.analyzeSentiment(
                'This is fraud! I will go to consumer forum and file a legal complaint'
            );

            expect(result.sentiment).toBe(Sentiment.ANGRY);
            expect(result.score).toBeLessThan(-0.5);
            expect(result.urgencyLevel).toBe(UrgencyLevel.CRITICAL);
        });

        it('should return keywords that influenced the analysis', async () => {
            const result = await mockAIService.analyzeSentiment('I am frustrated and disappointed');

            expect(result.keywords).toBeDefined();
            expect(result.keywords?.length).toBeGreaterThan(0);
        });
    });

    describe('suggestAgentResponse', () => {
        it('should return suggestions for a case', async () => {
            const result = await mockAIService.suggestAgentResponse(
                'case-123',
                'Customer asking about loan status'
            );

            expect(result.suggestions).toBeDefined();
            expect(result.suggestions.length).toBeGreaterThan(0);
        });

        it('should include greeting, response, and closing suggestions', async () => {
            const result = await mockAIService.suggestAgentResponse(
                'case-123',
                'Customer asking about EMI'
            );

            const categories = result.suggestions.map((s) => s.category);
            expect(categories).toContain('greeting');
            expect(categories).toContain('response');
            expect(categories).toContain('closing');
        });

        it('should include escalation suggestion for negative context', async () => {
            const result = await mockAIService.suggestAgentResponse(
                'case-123',
                'Customer is very angry and frustrated'
            );

            const categories = result.suggestions.map((s) => s.category);
            expect(categories).toContain('escalation');
        });

        it('should return suggestions with confidence scores', async () => {
            const result = await mockAIService.suggestAgentResponse('case-123', 'Normal query');

            result.suggestions.forEach((s) => {
                expect(s.confidence).toBeGreaterThan(0);
                expect(s.confidence).toBeLessThanOrEqual(1);
            });
        });
    });

    describe('searchKnowledgeBase', () => {
        it('should return relevant results for loan query', async () => {
            const results = await mockAIService.searchKnowledgeBase('loan status');

            expect(results.length).toBeGreaterThan(0);
            expect(results[0].relevanceScore).toBeGreaterThan(0);
        });

        it('should return results for EMI query', async () => {
            const results = await mockAIService.searchKnowledgeBase('EMI payment');

            expect(results.length).toBeGreaterThan(0);
        });

        it('should respect limit parameter', async () => {
            const results = await mockAIService.searchKnowledgeBase('loan', 2);

            expect(results.length).toBeLessThanOrEqual(2);
        });

        it('should return fallback results for no matches', async () => {
            const results = await mockAIService.searchKnowledgeBase('xyznonexistent');

            expect(results.length).toBeGreaterThan(0);
            expect(results[0].relevanceScore).toBeLessThanOrEqual(0.5);
        });
    });

    describe('checkHealth', () => {
        it('should return healthy status', async () => {
            const result = await mockAIService.checkHealth();

            expect(result.status).toBe('healthy');
            expect(result.latencyMs).toBeGreaterThanOrEqual(0);
            expect(result.lastChecked).toBeInstanceOf(Date);
        });

        it('should report all services as available', async () => {
            const result = await mockAIService.checkHealth();

            expect(result.services.llm).toBe(true);
            expect(result.services.knowledgeBase).toBe(true);
            expect(result.services.intentClassifier).toBe(true);
        });
    });
});
