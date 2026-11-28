export const HTTP_ERROR_CODES: Record<string, string> = {
    'AE-400': 'Bad request',
    'AE-401': 'Unauthorized request',
    'AE-403': 'Forbidden request',
    'AE-404': 'Not found',
    'AE-405': 'Method not allowed',
    'AE-409': 'Conflict',
    'AE-422': 'Unprocessable entity',
    'AE-429': 'Too many requests',
    'AE-500': 'Internal server error',
    'AE-502': 'Bad gateway',
    'AE-503': 'Service unavailable',
};

export const APP_ERROR_CODES: Record<string, string> = {
    // Authentication
    'AE-1001': 'Invalid credentials',
    'AE-1002': 'Token expired',
    'AE-1003': 'Token invalid',
    'AE-1004': 'Account locked',
    'AE-1005': 'Account deactivated',
    'AE-1006': 'OTP expired',
    'AE-1007': 'OTP invalid',
    'AE-1008': 'OTP max attempts',

    // Authorization
    'AE-2001': 'Insufficient permissions',
    'AE-2002': 'Queue access denied',
    'AE-2003': 'Case ownership violation',

    // User Management
    'AE-USER001': 'User not found',
    'AE-USER002': 'Email already exists',
    'AE-USER003': 'Employee ID already exists',
    'AE-USER004': 'Cannot deactivate last admin',
    'AE-USER005': 'Cannot deactivate yourself',
    'AE-USER006': 'User already in queue',
    'AE-USER007': 'User not in queue',
    'AE-USER008': 'Invalid role for operation',
    'AE-USER009': 'Only one active GRO allowed',
    'AE-USER010': 'Queue not found',

    // Business Logic - Case
    'AE-3001': 'Invalid case status transition',
    'AE-3002': 'Case already assigned',
    'AE-3003': 'Case not assigned',
    'AE-3004': 'Resolution notes required',
    'AE-3005': 'Case is closed',
    'AE-3006': 'Escalation reason required',

    // Business Logic - SLA
    'AE-3101': 'SLA config not found',
    'AE-3102': 'Cannot pause regulatory SLA',
    'AE-3103': 'SLA already paused',

    // External Services
    'AE-4001': 'Synoriq API error',
    'AE-4002': 'AI service error',
    'AE-4003': 'SMS service error',
    'AE-4004': 'Email service error',

    // Queue Management
    'AE-QUEUE001': 'Queue not found',
    'AE-QUEUE002': 'Queue code already exists',
    'AE-QUEUE003': 'Cannot delete queue with active cases',
    'AE-QUEUE004': 'Cannot delete or deactivate GRO queue',
    'AE-QUEUE005': 'Default queue already set',
    'AE-QUEUE006': 'GRO queue already exists',
    'AE-QUEUE007': 'Cannot deactivate queue with assigned agents',

    // Category Management
    'AE-CAT001': 'Category not found',
    'AE-CAT002': 'Category code already exists',
    'AE-CAT003': 'Cannot delete category with cases',
    'AE-CAT004': 'Invalid parent category',
    'AE-CAT005': 'Parent category is inactive',
    'AE-CAT006': 'Invalid category level',
    'AE-CAT007': 'Max category depth exceeded',
    'AE-CAT008': 'Queue not found for category link',

    // Case Management
    'AE-CASE001': 'Case not found',
    'AE-CASE002': 'Invalid status transition',
    'AE-CASE003': 'Case already assigned',
    'AE-CASE004': 'Case not assigned to you',
    'AE-CASE005': 'Resolution required',
    'AE-CASE006': 'Escalation reason required',
    'AE-CASE007': 'Cannot modify closed case',
    'AE-CASE008': 'Agent not in case queue',
    'AE-CASE009': 'Case already resolved',
    'AE-CASE010': 'Invalid case priority',
    'AE-CASE011': 'Case not assigned',
    'AE-CASE012': 'No agents available in queue',
    'AE-CASE013': 'Queue not assigned to case',
    'AE-CASE014': 'Withdrawal reason required',
    'AE-CASE015': 'Reopen reason required',
    'AE-CASE016': 'Case is in terminal state',

    // Database
    'AE-5001': 'Database error',
    'AE-5002': 'Redis error',

    // AI Service
    'AE-AI001': 'AI service unavailable',
    'AE-AI002': 'AI request timeout',
    'AE-AI003': 'Invalid AI response',
    'AE-AI004': 'Knowledge base search failed',
    'AE-AI005': 'Intent classification failed',
    'AE-AI006': 'Response generation failed',
    'AE-AI007': 'AI confidence too low',

    // WebSocket
    'AE-WS001': 'WebSocket authentication failed',
    'AE-WS002': 'Not authorized to join room',
    'AE-WS003': 'Invalid message format',
    'AE-WS004': 'Rate limit exceeded',
    'AE-WS005': 'Room not found',

    // Notification
    'AE-NOTIF001': 'Notification not found',
    'AE-NOTIF002': 'Template not found',
    'AE-NOTIF003': 'Template inactive',
    'AE-NOTIF004': 'Missing template variables',
    'AE-NOTIF005': 'SMS send failed',
    'AE-NOTIF006': 'Email send failed',
    'AE-NOTIF007': 'Invalid recipient',
    'AE-NOTIF008': 'Notification already sent',
    'AE-NOTIF009': 'Max retry attempts exceeded',
    'AE-NOTIF010': 'SMS provider unavailable',
    'AE-NOTIF011': 'Email provider unavailable',
    'AE-NOTIF012': 'Invalid notification channel',
    'AE-NOTIF013': 'Queue processing failed',

    // Knowledge Base
    'AE-KB001': 'File upload failed',
    'AE-KB002': 'Invalid file type. Only PDF and DOCX allowed',
    'AE-KB003': 'File too large. Maximum 10MB allowed',
    'AE-KB004': 'S3 upload failed',
    'AE-KB005': 'Document not found',
    'AE-KB006': 'Cannot retry document with current status',
    'AE-KB007': 'Failed to queue document for processing',
};

export const ERROR_CODES: Record<string, string> = {
    ...HTTP_ERROR_CODES,
    ...APP_ERROR_CODES,
};
