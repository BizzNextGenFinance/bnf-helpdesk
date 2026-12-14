/**
 * AI Service Types and Interfaces
 * Defines contracts for AI integration with the Python FastAPI AI Engine
 */

// Intent Classification
export enum CustomerIntent {
    LOAN_STATUS = 'LOAN_STATUS',
    EMI_STATUS = 'EMI_STATUS',
    PAYMENT_ISSUE = 'PAYMENT_ISSUE',
    COMPLAINT = 'COMPLAINT',
    IMPLICIT_COMPLAINT = 'IMPLICIT_COMPLAINT', // RBI compliance - detected from sentiment/keywords
    GENERAL_QUERY = 'GENERAL_QUERY',
    ESCALATION_REQUEST = 'ESCALATION_REQUEST',
    HUMAN_HANDOVER = 'HUMAN_HANDOVER',
    UNKNOWN = 'UNKNOWN',
}

export interface ExtractedEntity {
    type: string;
    value: string;
    confidence: number;
}

export interface IntentClassificationResult {
    intent: CustomerIntent;
    confidence: number;
    subIntent?: string;
    entities?: ExtractedEntity[];
}

// Sentiment Analysis
export enum Sentiment {
    POSITIVE = 'POSITIVE',
    NEUTRAL = 'NEUTRAL',
    NEGATIVE = 'NEGATIVE',
    ANGRY = 'ANGRY',
}

export enum UrgencyLevel {
    LOW = 'LOW',
    MEDIUM = 'MEDIUM',
    HIGH = 'HIGH',
    CRITICAL = 'CRITICAL',
}

export interface SentimentResult {
    sentiment: Sentiment;
    score: number;
    urgencyLevel: UrgencyLevel;
    keywords?: string[];
}

// Auto Response Generation
export interface ConversationMessage {
    role: 'customer' | 'agent' | 'ai';
    content: string;
    timestamp: Date;
}

export interface LoanDetails {
    loanId: string;
    loanNumber: string;
    productType: string;
    principalAmount: number;
    outstandingAmount: number;
    emiAmount: number;
    nextEmiDate?: Date;
    lastPaymentDate?: Date;
    status: string;
}

export interface CaseSummary {
    caseNumber: string;
    subject: string;
    status: string;
    createdAt: Date;
    categoryName?: string;
}

export interface AIContext {
    sessionId: string;
    conversationId: string;
    isAuthenticated: boolean;
    customerId?: string;
    customerName: string;
    customerMobile?: string;
    message: string;
    channel: string;
    conversationHistory?: ConversationMessage[];
    loanDetails?: LoanDetails;
    caseHistory?: CaseSummary[];
}

export interface AIResponseResult {
    response: string;
    confidence: number;
    sources?: string[];
    requiresHumanReview: boolean;
    suggestedActions?: string[];
    // Implicit complaint detection (RBI compliance)
    complaintDetected?: boolean;
    complaintSignals?: string[];
    intent?: string;
    caseCreated?: string; // Case number if AI created a case
    authStateChanged?: boolean;
}

// Category Suggestion
export interface CategorySuggestionResult {
    categoryId: string;
    categoryName: string;
    confidence: number;
    alternateCategories?: {
        categoryId: string;
        categoryName: string;
        confidence: number;
    }[];
}

// Agent Response Suggestions
export type SuggestionCategory = 'greeting' | 'response' | 'closing' | 'escalation';

export interface AgentSuggestion {
    id: string;
    text: string;
    confidence: number;
    category: SuggestionCategory;
}

export interface AgentSuggestionResult {
    suggestions: AgentSuggestion[];
}

// Knowledge Base
export interface KnowledgeBaseResult {
    id: string;
    title: string;
    content: string;
    relevanceScore: number;
    category: string;
}

// Health Check
export interface AIServiceStatus {
    llm: boolean;
    knowledgeBase: boolean;
    intentClassifier: boolean;
}

export interface AIHealthStatus {
    status: 'healthy' | 'degraded' | 'unavailable';
    latencyMs: number;
    lastChecked: Date;
    services: AIServiceStatus;
}

// Conversation Summarization
export interface ConversationSummaryInput {
    messages: Array<{ role: string; content: string }>;
    customerName?: string;
    caseNumber?: string;
    category?: string;
}

export interface ConversationSummaryResult {
    summary: string;
    keyIssues: string[];
    customerSentiment: string;
    recommendedActions: string[];
}

// AI Service Interface
export interface AIService {
    classifyIntent(
        message: string,
        context?: Record<string, unknown>
    ): Promise<IntentClassificationResult>;
    generateResponse(context: AIContext): Promise<AIResponseResult>;
    suggestCategory(message: string): Promise<CategorySuggestionResult>;
    analyzeSentiment(message: string): Promise<SentimentResult>;
    suggestAgentResponse(caseId: string, context: string): Promise<AgentSuggestionResult>;
    searchKnowledgeBase(query: string, limit?: number): Promise<KnowledgeBaseResult[]>;
    summarizeConversation(input: ConversationSummaryInput): Promise<ConversationSummaryResult>;
    getResolutionSuggestions(
        input: ResolutionSuggestionsInput
    ): Promise<ResolutionSuggestionsResult>;
    checkHealth(): Promise<AIHealthStatus>;
}

// AI Engine API Contracts (matches Python FastAPI endpoints)
export interface AIEngineClassifyIntentRequest {
    message: string;
    context?: Record<string, unknown>;
}

export interface AIEngineClassifyIntentResponse {
    intent: string;
    confidence: number;
    sub_intent?: string;
    entities?: Array<{ type: string; value: string; confidence: number }>;
}

export interface AIEngineGenerateResponseRequest {
    context: {
        session_id: string;
        conversation_id: string;
        is_authenticated: boolean;
        customer_id?: string;
        customer_name: string;
        customer_mobile?: string;
        message: string;
        channel: string;
        conversation_history?: Array<{ role: string; content: string; timestamp?: string }>;
        loan_details?: Record<string, unknown>;
        case_history?: Array<Record<string, unknown>>;
    };
}

export interface AIEngineGenerateResponseResponse {
    response: string;
    confidence: number;
    sources?: string[];
    requires_human_review: boolean;
    suggested_actions?: string[];
    // Implicit complaint detection (RBI compliance)
    complaint_detected?: boolean;
    complaint_signals?: string[];
    intent?: string;
    case_created?: string;
    auth_state_changed?: boolean;
}

export interface AIEngineSuggestCategoryRequest {
    message: string;
}

export interface AIEngineSuggestCategoryResponse {
    category_id: string;
    category_name: string;
    confidence: number;
    alternate_categories?: Array<{
        category_id: string;
        category_name: string;
        confidence: number;
    }>;
}

export interface AIEngineAnalyzeSentimentRequest {
    message: string;
}

export interface AIEngineAnalyzeSentimentResponse {
    sentiment: string;
    score: number;
    urgency: string;
    keywords?: string[];
}

export interface AIEngineSearchRequest {
    query: string;
    limit: number;
}

export interface AIEngineSearchResponse {
    results: Array<{
        id: string;
        title: string;
        content: string;
        relevance_score: number;
        category: string;
    }>;
}

export interface AIEngineHealthResponse {
    status: string;
    services: {
        llm: boolean;
        knowledge_base: boolean;
        intent_classifier: boolean;
    };
}

// Resolution Suggestions (AI-Powered Resolution Assistant)
export interface SimilarCaseForSuggestion {
    caseNumber: string;
    rootCause: string;
    actionTaken: string;
    category?: string;
    resolutionDays?: number;
}

export interface ResolutionSuggestionsInput {
    caseId: string;
    caseNumber: string;
    category?: string;
    messages: Array<{ role: string; content: string }>;
    similarCases: SimilarCaseForSuggestion[];
}

export interface ResolutionSuggestionsResult {
    suggestedRootCause: string;
    rootCauseConfidence: number;
    suggestedAction: string;
    suggestedResolution: string;
    reasoning: string;
    similarCaseReference?: string;
}

export interface AIEngineResolutionSuggestionsRequest {
    case_id: string;
    case_number: string;
    category?: string;
    messages: Array<{ role: string; content: string }>;
    similar_cases: Array<{
        case_number: string;
        root_cause: string;
        action_taken: string;
        category?: string;
        resolution_days?: number;
    }>;
}

export interface AIEngineResolutionSuggestionsResponse {
    suggested_root_cause: string;
    root_cause_confidence: number;
    suggested_action: string;
    suggested_resolution: string;
    reasoning: string;
    similar_case_reference?: string;
    timestamp: string;
}

// Configuration
export interface AIConfig {
    engineUrl: string;
    timeout: number;
    retries: number;
    confidenceThreshold: number;
    enableCache: boolean;
    cacheTtlSeconds: number;
    useMock: boolean;
}
