import {
    AIService,
    AIContext,
    AIHealthStatus,
    AIResponseResult,
    AgentSuggestionResult,
    CategorySuggestionResult,
    IntentClassificationResult,
    KnowledgeBaseResult,
    SentimentResult,
    CustomerIntent,
    Sentiment,
    UrgencyLevel,
    ResolutionSuggestionsInput,
    ResolutionSuggestionsResult,
} from '../types/ai';
import { env } from '../common/config';
import { mockAIService } from './MockAIService';
import { aiServiceImpl } from './AIServiceImpl';
import { ServiceUnavailable } from '../common/error';
import logger from '../common/logger';

class AIServiceFacade implements AIService {
    private primaryService: AIService;
    private fallbackService: AIService;

    constructor() {
        if (env.ai.useMock) {
            logger.info('AI Service: Using Mock implementation');
            this.primaryService = mockAIService;
            this.fallbackService = mockAIService;
        } else {
            logger.info('AI Service: Using real AI Engine implementation');
            this.primaryService = aiServiceImpl;
            this.fallbackService = mockAIService;
        }
    }

    private async withFallback<T>(
        operation: () => Promise<T>,
        fallbackOperation: () => Promise<T>,
        operationName: string
    ): Promise<T> {
        try {
            return await operation();
        } catch (error) {
            if (error instanceof ServiceUnavailable) {
                logger.warn({ operationName }, 'AI Service unavailable, using fallback');
                return await fallbackOperation();
            }
            throw error;
        }
    }

    async classifyIntent(
        message: string,
        context?: Record<string, unknown>
    ): Promise<IntentClassificationResult> {
        return this.withFallback(
            () => this.primaryService.classifyIntent(message, context),
            () => this.fallbackService.classifyIntent(message, context),
            'classifyIntent'
        );
    }

    async generateResponse(context: AIContext): Promise<AIResponseResult> {
        return this.withFallback(
            () => this.primaryService.generateResponse(context),
            () => this.fallbackService.generateResponse(context),
            'generateResponse'
        );
    }

    async suggestCategory(message: string): Promise<CategorySuggestionResult> {
        return this.withFallback(
            () => this.primaryService.suggestCategory(message),
            () => this.fallbackService.suggestCategory(message),
            'suggestCategory'
        );
    }

    async analyzeSentiment(message: string): Promise<SentimentResult> {
        return this.withFallback(
            () => this.primaryService.analyzeSentiment(message),
            () => this.fallbackService.analyzeSentiment(message),
            'analyzeSentiment'
        );
    }

    async suggestAgentResponse(caseId: string, context: string): Promise<AgentSuggestionResult> {
        return this.withFallback(
            () => this.primaryService.suggestAgentResponse(caseId, context),
            () => this.fallbackService.suggestAgentResponse(caseId, context),
            'suggestAgentResponse'
        );
    }

    async searchKnowledgeBase(query: string, limit?: number): Promise<KnowledgeBaseResult[]> {
        return this.withFallback(
            () => this.primaryService.searchKnowledgeBase(query, limit),
            () => this.fallbackService.searchKnowledgeBase(query, limit),
            'searchKnowledgeBase'
        );
    }

    async summarizeConversation(
        input: import('../types/ai').ConversationSummaryInput
    ): Promise<import('../types/ai').ConversationSummaryResult> {
        return this.withFallback(
            () => this.primaryService.summarizeConversation(input),
            () => this.fallbackService.summarizeConversation(input),
            'summarizeConversation'
        );
    }

    async checkHealth(): Promise<AIHealthStatus> {
        return this.primaryService.checkHealth();
    }

    async getResolutionSuggestions(
        input: ResolutionSuggestionsInput
    ): Promise<ResolutionSuggestionsResult> {
        return this.withFallback(
            () => this.primaryService.getResolutionSuggestions(input),
            () => this.fallbackService.getResolutionSuggestions(input),
            'getResolutionSuggestions'
        );
    }
}

export const aiService = new AIServiceFacade();

export {
    AIService,
    AIContext,
    AIHealthStatus,
    AIResponseResult,
    AgentSuggestionResult,
    CategorySuggestionResult,
    IntentClassificationResult,
    KnowledgeBaseResult,
    SentimentResult,
    CustomerIntent,
    Sentiment,
    UrgencyLevel,
};

export type { ConversationSummaryInput, ConversationSummaryResult } from '../types/ai';
