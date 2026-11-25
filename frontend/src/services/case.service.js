import ApiService from "./api.service";
import URLS from "../common/utils/apiUrls";
import { buildQueryString } from "../common/utils/helpers";

export const CaseService = {
  getAll: (params = {}) => {
    const queryString = buildQueryString(params);
    return ApiService.get(`${URLS.cases}${queryString}`);
  },

  getMyCases: (params = {}) => {
    // Backend auto-filters for AGENT role to show only their assigned cases
    const queryString = buildQueryString(params);
    return ApiService.get(`${URLS.cases}${queryString}`);
  },

  getUnassigned: (params = {}) => {
    // Filter for cases without assignee (requires SUPERVISOR/ADMIN role)
    const queryString = buildQueryString({ ...params, assignedTo: "null" });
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

  assign: (id, assigneeId) => {
    return ApiService.post(URLS.caseAssign(id), { data: { assigneeId } });
  },

  escalate: (id, reason, escalateTo) => {
    return ApiService.post(URLS.caseEscalate(id), { data: { reason, escalateTo } });
  },

  resolve: (id, resolution) => {
    return ApiService.post(URLS.caseResolve(id), { data: { resolution } });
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

  sendMessage: (id, messageData) => {
    return ApiService.post(URLS.caseMessages(id), { data: messageData });
  },
};

export default CaseService;
