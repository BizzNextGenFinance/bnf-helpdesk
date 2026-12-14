import ApiService from "./api.service";
import URLS from "../common/utils/apiUrls";
import { buildQueryString } from "../common/utils/helpers";

export const CaseService = {
  getAgentDashboard: () => {
    return ApiService.get(URLS.caseAgentDashboard);
  },

  getGRODashboard: () => {
    return ApiService.get(URLS.caseGRODashboard);
  },

  getAll: (params = {}) => {
    const queryString = buildQueryString(params);
    return ApiService.get(`${URLS.cases}${queryString}`);
  },

  getMyCases: (params = {}) => {
    // Pass assignee=mine to tell backend to filter by current user's ID
    const queryString = buildQueryString({ ...params, assignee: 'mine' });
    return ApiService.get(`${URLS.cases}${queryString}`);
  },

  getUnassigned: (params = {}) => {
    // Filter for cases without assignee (requires GRO/ADMIN role)
    const queryString = buildQueryString({ ...params, assignedTo: "null" });
    return ApiService.get(`${URLS.cases}${queryString}`);
  },

  getEscalated: (params = {}) => {
    // Filter for escalated cases (requires GRO/ADMIN role)
    const queryString = buildQueryString({ ...params, isEscalated: true });
    return ApiService.get(`${URLS.cases}${queryString}`);
  },

  getById: (id) => {
    return ApiService.get(URLS.case(id));
  },

  create: (caseData) => {
    return ApiService.post(URLS.cases, { data: caseData });
  },

  update: (id, caseData) => {
    return ApiService.patch(URLS.case(id), { data: caseData });
  },

  assign: (id, agentId) => {
    return ApiService.post(URLS.caseAssign(id), { data: { agentId } });
  },

  escalate: (id, reason, escalateTo) => {
    // Backend only accepts 'GRO' as escalateTo value and auto-selects the GRO user
    return ApiService.post(URLS.caseEscalate(id), { data: { reason, escalateTo: 'GRO' } });
  },

  takeover: (id) => {
    return ApiService.post(URLS.caseTakeover(id));
  },

  leaveHandover: (id) => {
    return ApiService.post(URLS.caseLeave(id));
  },

  resolve: (id, resolution) => {
    return ApiService.post(URLS.caseResolve(id), { data: { resolutionSummary: resolution } });
  },

  // Resolution Approval Workflow
  getPendingApprovals: () => {
    return ApiService.get(URLS.casePendingApprovals);
  },

  approveResolution: (id, approvalNotes = "") => {
    return ApiService.post(URLS.caseApprove(id), { data: { approvalNotes } });
  },

  rejectResolution: (id, rejectionReason) => {
    return ApiService.post(URLS.caseReject(id), { data: { rejectionReason } });
  },

  withdraw: (id, reason) => {
    return ApiService.post(URLS.caseWithdraw(id), { data: { reason } });
  },

  close: (id, reason) => {
    return ApiService.post(URLS.caseClose(id), { data: { reason } });
  },

  reopen: (id, reason) => {
    return ApiService.post(URLS.caseReopen(id), { data: { reason } });
  },

  getNotes: (id) => {
    return ApiService.get(URLS.caseNotes(id));
  },

  addNote: (id, noteData) => {
    return ApiService.post(URLS.caseNotes(id), { data: noteData });
  },

  getHistory: (id) => {
    return ApiService.get(URLS.caseHistory(id));
  },

  getMessages: (id, params = {}) => {
    const queryString = buildQueryString(params);
    return ApiService.get(`${URLS.caseMessages(id)}${queryString}`);
  },

  markMessagesAsRead: (id) => {
    return ApiService.post(`${URLS.caseMessages(id)}/read`);
  },

  sendMessage: (id, messageData, file = null) => {
    if (file) {
      const formData = new FormData();
      formData.append("content", messageData.content);
      formData.append("isInternal", messageData.isInternal ? "true" : "false");
      formData.append("file", file);
      return ApiService.postForm(URLS.caseMessages(id), formData);
    }
    return ApiService.post(URLS.caseMessages(id), { data: messageData });
  },

  getAttachments: (caseId) => {
    return ApiService.get(URLS.caseAttachments(caseId));
  },

  uploadAttachment: (caseId, file) => {
    const formData = new FormData();
    formData.append("file", file);
    return ApiService.postForm(URLS.caseAttachments(caseId), formData);
  },

  downloadAttachment: (attachmentId) => {
    return URLS.attachmentDownload(attachmentId);
  },

  deleteAttachment: (attachmentId) => {
    return ApiService.delete(URLS.attachment(attachmentId));
  },

  // Investigation Notes
  getInvestigationNotes: (caseId, params = {}) => {
    const queryString = params.grouped ? "?grouped=true" : "";
    return ApiService.get(`${URLS.caseInvestigationNotes(caseId)}${queryString}`);
  },

  getInvestigationNoteSummary: (caseId) => {
    return ApiService.get(URLS.caseInvestigationNoteSummary(caseId));
  },

  addInvestigationNote: (caseId, noteData) => {
    return ApiService.post(URLS.caseInvestigationNotes(caseId), { data: noteData });
  },

  updateInvestigationNote: (caseId, noteId, noteData) => {
    return ApiService.patch(URLS.caseInvestigationNote(caseId, noteId), { data: noteData });
  },

  approveInvestigationNote: (caseId, noteId, status) => {
    return ApiService.post(URLS.caseInvestigationNoteApprove(caseId, noteId), { data: { status } });
  },

  deleteInvestigationNote: (caseId, noteId) => {
    return ApiService.delete(URLS.caseInvestigationNote(caseId, noteId));
  },

  // Resolution Suggestions (AI-Powered Resolution Assistant)
  getResolutionSuggestions: (caseId) => {
    return ApiService.get(URLS.caseResolutionSuggestions(caseId));
  },
};

export default CaseService;
