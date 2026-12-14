import {
    AIService,
    AIContext,
    AIHealthStatus,
    AIResponseResult,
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
    AIEngineClassifyIntentResponse,
    AIEngineGenerateResponseResponse,
    AIEngineSuggestCategoryResponse,
    AIEngineAnalyzeSentimentResponse,
    AIEngineSearchResponse,
    AIEngineHealthResponse,
    AIEngineResolutionSuggestionsResponse,
} from '../types/ai';
import { env } from '../common/config';
import { ServiceUnavailable, BadGateway } from '../common/error';
import logger from '../common/logger';

interface CircuitBreakerState {
    failures: number;
    lastFailure: Date | null;
    isOpen: boolean;
}

const CIRCUIT_BREAKER_THRESHOLD = 5;
const CIRCUIT_BREAKER_RESET_MS = 30000;

class AIServiceImpl implements AIService {
    private readonly baseUrl: string;
    private readonly timeout: number;
    private readonly retries: number;
    private circuitBreaker: CircuitBreakerState;
    private cache: Map<string, { data: unknown; expiry: number }>;

    constructor() {
        this.baseUrl = env.ai.engineUrl;
        this.timeout = env.ai.timeout;
        this.retries = env.ai.retries;
        this.circuitBreaker = {
            failures: 0,
            lastFailure: null,
            isOpen: false,
        };
        this.cache = new Map();
    }

    private checkCircuitBreaker(): void {
        if (!this.circuitBreaker.isOpen) return;

        const now = Date.now();
        const lastFailure = this.circuitBreaker.lastFailure?.getTime() ?? 0;

        if (now - lastFailure > CIRCUIT_BREAKER_RESET_MS) {
            logger.info('AI Service circuit breaker reset - attempting half-open state');
            this.circuitBreaker.isOpen = false;
            this.circuitBreaker.failures = 0;
        } else {
            throw new ServiceUnavailable('AI service temporarily unavailable', 'AE-AI001');
        }
    }

    private recordFailure(): void {
        this.circuitBreaker.failures++;
        this.circuitBreaker.lastFailure = new Date();

        if (this.circuitBreaker.failures >= CIRCUIT_BREAKER_THRESHOLD) {
            logger.warn(
                { failures: this.circuitBreaker.failures },
                'AI Service circuit breaker opened'
            );
            this.circuitBreaker.isOpen = true;
        }
    }

    private recordSuccess(): void {
        this.circuitBreaker.failures = 0;
        this.circuitBreaker.isOpen = false;
    }

    private getCacheKey(method: string, params: unknown): string {
        return `${method}:${JSON.stringify(params)}`;
    }

    private getFromCache<T>(key: string): T | null {
        if (!env.ai.enableCache) return null;

        const cached = this.cache.get(key);
        if (cached && cached.expiry > Date.now()) {
            return cached.data as T;
        }

        this.cache.delete(key);
        return null;
    }

    private setCache(key: string, data: unknown): void {
        if (!env.ai.enableCache) return;

        this.cache.set(key, {
            data,
            expiry: Date.now() + env.ai.cacheTtlSeconds * 1000,
        });
    }

    private async makeRequest<T>(
        endpoint: string,
        method: 'GET' | 'POST',
        body?: unknown,
        retryCount: number = 0
    ): Promise<T> {
        this.checkCircuitBreaker();

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);

        try {
            const url = new URL(endpoint, this.baseUrl);
            const options: RequestInit = {
                method,
                headers: {
                    'Content-Type': 'application/json',
                },
                signal: controller.signal,
            };

            if (body && method === 'POST') {
                options.body = JSON.stringify(body);
            }

            const response = await fetch(url.toString(), options);

            if (!response.ok) {
                const errorText = await response.text();
                logger.error(
                    { status: response.status, error: errorText },
                    'AI Engine request failed'
                );
                throw new BadGateway(`AI Engine error: ${response.status}`, 'AE-AI003');
            }

            const data = (await response.json()) as T;
            this.recordSuccess();
            return data;
        } catch (error) {
            if (error instanceof BadGateway || error instanceof ServiceUnavailable) {
                this.recordFailure();
                throw error;
            }

            if (error instanceof Error) {
                if (error.name === 'AbortError') {
                    logger.error({ timeout: this.timeout }, 'AI Engine request timeout');
                    this.recordFailure();

                    if (retryCount < this.retries) {
                        logger.info({ retryCount: retryCount + 1 }, 'Retrying AI Engine request');
                        return this.makeRequest<T>(endpoint, method, body, retryCount + 1);
                    }

                    throw new ServiceUnavailable('AI service request timeout', 'AE-AI002');
                }

                logger.error({ error: error.message }, 'AI Engine request error');
                this.recordFailure();

                if (retryCount < this.retries) {
                    logger.info({ retryCount: retryCount + 1 }, 'Retrying AI Engine request');
                    return this.makeRequest<T>(endpoint, method, body, retryCount + 1);
                }
            }

            throw new ServiceUnavailable('AI service unavailable', 'AE-AI001');
        } finally {
            clearTimeout(timeoutId);
        }
    }

    async classifyIntent(
        message: string,
        context?: Record<string, unknown>
    ): Promise<IntentClassificationResult> {
        const cacheKey = this.getCacheKey('classifyIntent', { message });
        const cached = this.getFromCache<IntentClassificationResult>(cacheKey);
        if (cached) return cached;

        try {
            const response = await this.makeRequest<AIEngineClassifyIntentResponse>(
                '/classify-intent',
                'POST',
                { message, context }
            );

            const result: IntentClassificationResult = {
                intent: (response.intent as CustomerIntent) || CustomerIntent.UNKNOWN,
                confidence: response.confidence,
                subIntent: response.sub_intent,
                entities: response.entities?.map((e) => ({
                    type: e.type,
                    value: e.value,
                    confidence: e.confidence,
                })),
            };

            this.setCache(cacheKey, result);
            return result;
        } catch (error) {
            logger.error({ error }, 'Intent classification failed');
            throw error;
        }
    }

    async generateResponse(context: AIContext): Promise<AIResponseResult> {
        try {
            const response = await this.makeRequest<AIEngineGenerateResponseResponse>(
                'generate-response',
                'POST',
                {
                    context: {
                        session_id: context.sessionId,
                        conversation_id: context.conversationId,
                        is_authenticated: context.isAuthenticated,
                        customer_id: context.customerId,
                        customer_name: context.customerName,
                        customer_mobile: context.customerMobile,
                        message: context.message,
                        channel: context.channel,
                        conversation_history: context.conversationHistory?.map((msg) => ({
                            role: msg.role,
                            content: msg.content,
                            timestamp: msg.timestamp.toISOString(),
                        })),
                        loan_details: context.loanDetails,
                        case_history: context.caseHistory?.map((c) => ({
                            case_number: c.caseNumber,
                            subject: c.subject,
                            status: c.status,
                            created_at: c.createdAt.toISOString(),
                            category_name: c.categoryName,
                        })),
                    },
                }
            );

            // Log if implicit complaint detected (for monitoring/analytics)
            if (response.complaint_detected) {
                logger.info(
                    {
                        complaintDetected: true,
                        signals: response.complaint_signals,
                        intent: response.intent,
                        caseCreated: response.case_created,
                    },
                    'Implicit complaint detected by AI'
                );
            }

            return {
                response: response.response,
                confidence: response.confidence,
                sources: response.sources,
                requiresHumanReview: response.requires_human_review,
                suggestedActions: response.suggested_actions,
                // Implicit complaint detection (RBI compliance)
                complaintDetected: response.complaint_detected,
                complaintSignals: response.complaint_signals,
                intent: response.intent,
                caseCreated: response.case_created,
                authStateChanged: response.auth_state_changed,
            };
        } catch (error) {
            logger.error({ error }, 'Response generation failed');
            throw error;
        }
    }

    async suggestCategory(message: string): Promise<CategorySuggestionResult> {
        const cacheKey = this.getCacheKey('suggestCategory', { message });
        const cached = this.getFromCache<CategorySuggestionResult>(cacheKey);
        if (cached) return cached;

        try {
            const response = await this.makeRequest<AIEngineSuggestCategoryResponse>(
                'suggest-category',
                'POST',
                { message }
            );

            const result: CategorySuggestionResult = {
                categoryId: response.category_id,
                categoryName: response.category_name,
                confidence: response.confidence,
                alternateCategories: response.alternate_categories?.map((c) => ({
                    categoryId: c.category_id,
                    categoryName: c.category_name,
                    confidence: c.confidence,
                })),
            };

            this.setCache(cacheKey, result);
            return result;
        } catch (error) {
            logger.error({ error }, 'Category suggestion failed');
            throw error;
        }
    }

    async analyzeSentiment(message: string): Promise<SentimentResult> {
        const cacheKey = this.getCacheKey('analyzeSentiment', { message });
        const cached = this.getFromCache<SentimentResult>(cacheKey);
        if (cached) return cached;

        try {
            const response = await this.makeRequest<AIEngineAnalyzeSentimentResponse>(
                'analyze-sentiment',
                'POST',
                { message }
            );

            const result: SentimentResult = {
                sentiment: (response.sentiment as Sentiment) || Sentiment.NEUTRAL,
                score: response.score,
                urgencyLevel: (response.urgency as UrgencyLevel) || UrgencyLevel.MEDIUM,
                keywords: response.keywords,
            };

            this.setCache(cacheKey, result);
            return result;
        } catch (error) {
            logger.error({ error }, 'Sentiment analysis failed');
            throw error;
        }
    }

    async suggestAgentResponse(caseId: string, context: string): Promise<AgentSuggestionResult> {
        try {
            const response = await this.makeRequest<{
                suggestions: Array<{
                    id: string;
                    text: string;
                    confidence: number;
                    category: string;
                }>;
            }>('/suggest-agent-response', 'POST', { case_id: caseId, context });

            return {
                suggestions: response.suggestions.map((s) => ({
                    id: s.id,
                    text: s.text,
                    confidence: s.confidence,
                    category: s.category as 'greeting' | 'response' | 'closing' | 'escalation',
                })),
            };
        } catch (error) {
            logger.error({ error }, 'Agent response suggestion failed');
            throw error;
        }
    }

    async searchKnowledgeBase(query: string, limit: number = 5): Promise<KnowledgeBaseResult[]> {
        const cacheKey = this.getCacheKey('searchKnowledgeBase', { query, limit });
        const cached = this.getFromCache<KnowledgeBaseResult[]>(cacheKey);
        if (cached) return cached;

        try {
            const url = `/search?query=${encodeURIComponent(query)}&limit=${limit}`;
            const response = await this.makeRequest<AIEngineSearchResponse>(url, 'GET');

            const results: KnowledgeBaseResult[] = response.results.map((r) => ({
                id: r.id,
                title: r.title,
                content: r.content,
                relevanceScore: r.relevance_score,
                category: r.category,
            }));

            this.setCache(cacheKey, results);
            return results;
        } catch (error) {
            logger.error({ error }, 'Knowledge base search failed');
            throw error;
        }
    }

    async checkHealth(): Promise<AIHealthStatus> {
        const startTime = Date.now();

        try {
            const response = await this.makeRequest<AIEngineHealthResponse>('/health', 'GET');
            const latencyMs = Date.now() - startTime;

            return {
                status: response.status as 'healthy' | 'degraded' | 'unavailable',
                latencyMs,
                lastChecked: new Date(),
                services: {
                    llm: response.services.llm,
                    knowledgeBase: response.services.knowledge_base,
                    intentClassifier: response.services.intent_classifier,
                },
            };
        } catch {
            return {
                status: 'unavailable',
                latencyMs: Date.now() - startTime,
                lastChecked: new Date(),
                services: {
                    llm: false,
                    knowledgeBase: false,
                    intentClassifier: false,
                },
            };
        }
    }

    async summarizeConversation(
        input: ConversationSummaryInput
    ): Promise<ConversationSummaryResult> {
        try {
            const response = await this.makeRequest<{
                summary: string;
                key_issues: string[];
                customer_sentiment: string;
                recommended_actions: string[];
            }>('summarize', 'POST', {
                messages: input.messages,
                customer_name: input.customerName,
                case_number: input.caseNumber,
                category: input.category,
            });

            return {
                summary: response.summary,
                keyIssues: response.key_issues || [],
                customerSentiment: response.customer_sentiment || 'NEUTRAL',
                recommendedActions: response.recommended_actions || [],
            };
        } catch (error) {
            logger.error({ error }, 'Conversation summarization failed');
            throw error;
        }
    }

    async getResolutionSuggestions(
        input: ResolutionSuggestionsInput
    ): Promise<ResolutionSuggestionsResult> {
        try {
            logger.info({ caseId: input.caseId }, 'Getting AI resolution suggestions');

            const response = await this.makeRequest<AIEngineResolutionSuggestionsResponse>(
                'resolution-suggestions',
                'POST',
                {
                    case_id: input.caseId,
                    case_number: input.caseNumber,
                    category: input.category,
                    messages: input.messages,
                    similar_cases: input.similarCases.map((c) => ({
                        case_number: c.caseNumber,
                        root_cause: c.rootCause,
                        action_taken: c.actionTaken,
                        category: c.category,
                        resolution_days: c.resolutionDays,
                    })),
                }
            );

            return {
                suggestedRootCause: response.suggested_root_cause,
                rootCauseConfidence: response.root_cause_confidence,
                suggestedAction: response.suggested_action,
                suggestedResolution: response.suggested_resolution,
                reasoning: response.reasoning,
                similarCaseReference: response.similar_case_reference,
            };
        } catch (error) {
            logger.error({ error }, 'Resolution suggestions failed');
            // Return fallback instead of throwing
            return {
                suggestedRootCause: 'AI suggestion unavailable',
                rootCauseConfidence: 0,
                suggestedAction: 'Please investigate manually',
                suggestedResolution: 'We are working on resolving your concern.',
                reasoning: 'AI suggestion service temporarily unavailable',
            };
        }
    }
}

export const aiServiceImpl = new AIServiceImpl();
