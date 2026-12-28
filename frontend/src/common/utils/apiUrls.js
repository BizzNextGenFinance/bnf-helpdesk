// Support both Vite env vars and window globals (for CDN bundle)
const getBaseUrl = () => {
  // CDN bundle uses window globals
  if (typeof window !== "undefined" && window.__BNF_API_URL__) {
    return window.__BNF_API_URL__;
  }
  // Vite app uses env vars
  return import.meta.env?.VITE_API_BASE_URL || "";
};

export function toApiUrl(path) {
  if (typeof path !== "string") return "";
  if (/^(https?:|blob:|data:)/i.test(path)) return path;

  const base = getBaseUrl().replace(/\/+$/, "");
  const cleanPath = path.replace(/^\/+/, "");
  return `${base}/${cleanPath}`;
}

export const URLS = {
  // Auth
  login: toApiUrl("/api/v1/auth/login"),
  customerRequestOtp: toApiUrl("/api/v1/auth/customer/request-otp"),
  customerVerifyOtp: toApiUrl("/api/v1/auth/customer/verify-otp"),
  logout: toApiUrl("/api/v1/auth/logout"),
  refresh: toApiUrl("/api/v1/auth/refresh"),
  me: toApiUrl("/api/v1/auth/me"),
  changePassword: toApiUrl("/api/v1/auth/change-password"),
  logoutAll: toApiUrl("/api/v1/auth/logout-all"),
  sessions: toApiUrl("/api/v1/auth/sessions"),
  revokeSession: (sessionId) => toApiUrl(`/api/v1/auth/sessions/${sessionId}`),

  // Users
  users: toApiUrl("/api/v1/users"),
  user: (id) => toApiUrl(`/api/v1/users/${id}`),
  userActivate: (id) => toApiUrl(`/api/v1/users/${id}/activate`),
  userDeactivate: (id) => toApiUrl(`/api/v1/users/${id}/deactivate`),
  userSuspend: (id) => toApiUrl(`/api/v1/users/${id}/suspend`),
  userResendInvitation: (id) => toApiUrl(`/api/v1/users/${id}/resend-invitation`),
  userAcceptInvitation: toApiUrl("/api/v1/users/accept-invitation"),
  userQueues: (id) => toApiUrl(`/api/v1/users/${id}/queues`),
  userQueue: (userId, queueId) => toApiUrl(`/api/v1/users/${userId}/queues/${queueId}`),

  // Profile
  profile: toApiUrl("/api/v1/profile"),
  profilePassword: toApiUrl("/api/v1/profile/password"),

  // Queues
  queues: toApiUrl("/api/v1/queues"),
  queue: (id) => toApiUrl(`/api/v1/queues/${id}`),
  queueActivate: (id) => toApiUrl(`/api/v1/queues/${id}/activate`),
  queueDeactivate: (id) => toApiUrl(`/api/v1/queues/${id}/deactivate`),
  queueStats: (id) => toApiUrl(`/api/v1/queues/${id}/stats`),
  queueMembers: (id) => toApiUrl(`/api/v1/queues/${id}/members`),
  queueMember: (queueId, userId) => toApiUrl(`/api/v1/queues/${queueId}/members/${userId}`),
  queueCategories: (id) => toApiUrl(`/api/v1/queues/${id}/categories`),
  queueCategory: (queueId, categoryId) => toApiUrl(`/api/v1/queues/${queueId}/categories/${categoryId}`),

  // Categories
  categories: toApiUrl("/api/v1/categories"),
  category: (id) => toApiUrl(`/api/v1/categories/${id}`),
  categoryTree: toApiUrl("/api/v1/categories/tree"),
  categoryActivate: (id) => toApiUrl(`/api/v1/categories/${id}/activate`),
  categoryDeactivate: (id) => toApiUrl(`/api/v1/categories/${id}/deactivate`),
  categoryMembers: (id) => toApiUrl(`/api/v1/categories/${id}/members`),
  categoryMember: (categoryId, userId) => toApiUrl(`/api/v1/categories/${categoryId}/members/${userId}`),
  categoryAvailableAgents: (id) => toApiUrl(`/api/v1/categories/${id}/available-agents`),

  // Cases
  cases: toApiUrl("/api/v1/cases"),
  caseAgentDashboard: toApiUrl("/api/v1/cases/dashboard/agent"),
  caseGRODashboard: toApiUrl("/api/v1/cases/dashboard/gro"),
  case: (id) => toApiUrl(`/api/v1/cases/${id}`),
  caseAssign: (id) => toApiUrl(`/api/v1/cases/${id}/assign`),
  caseEscalate: (id) => toApiUrl(`/api/v1/cases/${id}/escalate`),
  caseResolve: (id) => toApiUrl(`/api/v1/cases/${id}/resolve`),
  caseClose: (id) => toApiUrl(`/api/v1/cases/${id}/close`),
  caseReopen: (id) => toApiUrl(`/api/v1/cases/${id}/reopen`),
  caseNotes: (id) => toApiUrl(`/api/v1/cases/${id}/notes`),
  caseHistory: (id) => toApiUrl(`/api/v1/cases/${id}/history`),
  caseMessages: (id) => toApiUrl(`/api/v1/cases/${id}/messages`),
  caseTakeover: (id) => toApiUrl(`/api/v1/cases/${id}/takeover`),
  caseLeave: (id) => toApiUrl(`/api/v1/cases/${id}/leave`),
  // Investigation Notes
  caseInvestigationNotes: (id) => toApiUrl(`/api/v1/cases/${id}/investigation-notes`),
  caseInvestigationNote: (caseId, noteId) => toApiUrl(`/api/v1/cases/${caseId}/investigation-notes/${noteId}`),
  caseInvestigationNoteSummary: (id) => toApiUrl(`/api/v1/cases/${id}/investigation-notes/summary`),
  caseInvestigationNoteApprove: (caseId, noteId) => toApiUrl(`/api/v1/cases/${caseId}/investigation-notes/${noteId}/approve`),
  // Resolution Suggestions (AI-Powered Resolution Assistant)
  caseResolutionSuggestions: (id) => toApiUrl(`/api/v1/cases/${id}/resolution-suggestions`),
  // Resolution Approval Workflow
  casePendingApprovals: toApiUrl("/api/v1/cases/pending-approvals"),
  caseApprove: (id) => toApiUrl(`/api/v1/cases/${id}/approve`),
  caseReject: (id) => toApiUrl(`/api/v1/cases/${id}/reject`),
  caseWithdraw: (id) => toApiUrl(`/api/v1/cases/${id}/withdraw`),

  // SLA
  slaConfigs: toApiUrl("/api/v1/sla-configs"),
  slaConfig: (id) => toApiUrl(`/api/v1/sla-configs/${id}`),
  slaConfigActivate: (id) => toApiUrl(`/api/v1/sla-configs/${id}/activate`),
  slaConfigDeactivate: (id) => toApiUrl(`/api/v1/sla-configs/${id}/deactivate`),

  // Templates (Notification)
  templates: toApiUrl("/api/v1/notification-templates"),
  template: (id) => toApiUrl(`/api/v1/notification-templates/${id}`),
  templateActivate: (id) => toApiUrl(`/api/v1/notification-templates/${id}/activate`),
  templateDeactivate: (id) => toApiUrl(`/api/v1/notification-templates/${id}/deactivate`),

  // Response Templates (Agent Canned Responses)
  responseTemplates: toApiUrl("/api/v1/templates/response"),
  responseTemplate: (id) => toApiUrl(`/api/v1/templates/response/${id}`),

  // Attachments
  caseAttachments: (caseId) => toApiUrl(`/api/v1/cases/${caseId}/attachments`),
  attachmentDownload: (id) => toApiUrl(`/api/v1/attachments/${id}/download`),
  attachment: (id) => toApiUrl(`/api/v1/attachments/${id}`),

  // AI
  aiHealth: toApiUrl("/api/v1/ai/health"),
  aiClassifyIntent: toApiUrl("/api/v1/ai/classify-intent"),
  aiSuggestCategory: toApiUrl("/api/v1/ai/suggest-category"),

  // Knowledge Base
  knowledgeDocuments: toApiUrl("/api/v1/knowledge/documents"),
  knowledgeDocument: (id) => toApiUrl(`/api/v1/knowledge/documents/${id}`),
  knowledgeDocumentDownload: (id) => toApiUrl(`/api/v1/knowledge/documents/${id}/download`),
  knowledgeDocumentRetry: (id) => toApiUrl(`/api/v1/knowledge/documents/${id}/retry`),
  knowledgeDocumentStats: toApiUrl("/api/v1/knowledge/documents/stats"),

  // Health
  health: toApiUrl("/health"),

  // Admin
  adminDashboard: toApiUrl("/api/v1/admin/dashboard"),
  adminAISettings: toApiUrl("/api/v1/admin/settings/ai"),

  // Analytics
  complaintPatterns: toApiUrl("/api/v1/analytics/complaint-patterns"),
  complaintPatternsRefresh: toApiUrl("/api/v1/analytics/complaint-patterns/refresh"),
};

export default URLS;
