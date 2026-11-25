import ApiService from "./api.service";
import URLS from "../common/utils/apiUrls";
import { buildQueryString } from "../common/utils/helpers";

export const UserService = {
  getAll: (params = {}) => {
    const queryString = buildQueryString(params);
    return ApiService.get(`${URLS.users}${queryString}`);
  },

  getById: (id) => {
    return ApiService.get(URLS.user(id));
  },

  create: (userData) => {
    return ApiService.post(URLS.users, { data: userData });
  },

  update: (id, userData) => {
    return ApiService.patch(URLS.user(id), { data: userData });
  },

  delete: (id) => {
    return ApiService.delete(URLS.user(id));
  },

  activate: (id) => {
    return ApiService.post(URLS.userActivate(id));
  },

  deactivate: (id) => {
    return ApiService.post(URLS.userDeactivate(id));
  },

  suspend: (id) => {
    return ApiService.post(URLS.userSuspend(id));
  },

  resendInvitation: (id) => {
    return ApiService.post(URLS.userResendInvitation(id));
  },

  getQueues: (id) => {
    return ApiService.get(URLS.userQueues(id));
  },

  assignToQueue: (userId, queueId) => {
    return ApiService.post(URLS.userQueue(userId, queueId));
  },

  removeFromQueue: (userId, queueId) => {
    return ApiService.delete(URLS.userQueue(userId, queueId));
  },
};

export default UserService;
