import ApiService from "./api.service";
import URLS from "../common/utils/apiUrls";
import { buildQueryString } from "../common/utils/helpers";

export const QueueService = {
  getAll: (params = {}) => {
    const queryString = buildQueryString(params);
    return ApiService.get(`${URLS.queues}${queryString}`);
  },

  getById: (id) => {
    return ApiService.get(URLS.queue(id));
  },

  create: (queueData) => {
    return ApiService.post(URLS.queues, { data: queueData });
  },

  update: (id, queueData) => {
    return ApiService.patch(URLS.queue(id), { data: queueData });
  },

  delete: (id) => {
    return ApiService.delete(URLS.queue(id));
  },

  activate: (id) => {
    return ApiService.post(URLS.queueActivate(id));
  },

  deactivate: (id) => {
    return ApiService.post(URLS.queueDeactivate(id));
  },

  getStats: (id) => {
    return ApiService.get(URLS.queueStats(id));
  },

  getMembers: (id) => {
    return ApiService.get(URLS.queueMembers(id));
  },

  addMember: (queueId, userId) => {
    return ApiService.post(URLS.queueMember(queueId, userId));
  },

  removeMember: (queueId, userId) => {
    return ApiService.delete(URLS.queueMember(queueId, userId));
  },

  getCategories: (id) => {
    return ApiService.get(URLS.queueCategories(id));
  },

  assignCategory: (queueId, categoryId) => {
    return ApiService.post(URLS.queueCategory(queueId, categoryId));
  },

  removeCategory: (queueId, categoryId) => {
    return ApiService.delete(URLS.queueCategory(queueId, categoryId));
  },
};

export default QueueService;
