export { tokenService } from './TokenService';
export type {
    AccessTokenPayload,
    RefreshTokenPayload,
    DecodedAccessToken,
    DecodedRefreshToken,
} from './TokenService';

export { authService } from './AuthService';
export type { LoginDto, LoginResult, RefreshResult, CurrentUserResult } from './AuthService';

export { userService } from './UserService';
export type { CreateUserDto, UpdateUserDto, UpdateProfileDto, UserResponse } from './UserService';

export { queueService } from './QueueService';
export type {
    CreateQueueDto,
    UpdateQueueDto,
    QueueFilterDto,
    QueueResponse,
    QueueStats,
} from './QueueService';

export { categoryService } from './CategoryService';
export type {
    CreateCategoryDto,
    UpdateCategoryDto,
    CategoryFilterDto,
    CategoryResponse,
    CategoryTreeNode,
} from './CategoryService';

export { caseService } from './CaseService';
export type {
    CreateCaseDto,
    UpdateCaseDto,
    CaseFilterDto,
    ResolveCaseDto,
    EscalateCaseDto,
    AddNoteDto,
    CaseResponse,
    CaseNoteResponse,
    CaseHistoryEntry,
} from './CaseService';

export { aiService } from './AIService';
export type {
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
} from './AIService';

export { notificationService } from './NotificationService';
export { templateService } from './TemplateService';
export { emailIngestionService } from './EmailIngestionService';
export type { EmailIngestionResult } from './EmailIngestionService';

export { attachmentIngestionService } from './AttachmentIngestionService';
export type {
    AttachmentIngestionInput,
    AttachmentIngestionResult,
} from './AttachmentIngestionService';

export { storageService } from './storage';
export type {
    IStorageService,
    StorageMetadata,
    StorageUploadResult,
    PreSignedUrlResult,
} from './storage';

export { socketService } from './SocketService';

export { synoriqService } from './SynoriqService';
export type {
    ISynoriqService,
    LoanSummary,
    LoanDetails,
    EMISchedule,
    EMIScheduleItem,
    OverdueDetails,
    PaymentReceipt,
} from './SynoriqService';

export { systemSettingsService } from './SystemSettingsService';
export type { AISettings } from './SystemSettingsService';

export { cacheService } from './CacheService';
