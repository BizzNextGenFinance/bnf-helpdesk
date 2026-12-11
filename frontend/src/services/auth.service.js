import ApiService from "./api.service";
import URLS from "../common/utils/apiUrls";

export const AuthService = {
  login: (email, password) => {
    return ApiService.post(URLS.login, { data: { email, password } });
  },

  logout: () => {
    return ApiService.post(URLS.logout);
  },

  me: (options = {}) => {
    return ApiService.get(URLS.me, options);
  },

  refresh: () => {
    return ApiService.post(URLS.refresh);
  },

  changePassword: (currentPassword, newPassword, confirmPassword) => {
    return ApiService.post(URLS.changePassword, {
      data: { currentPassword, newPassword, confirmPassword },
    });
  },

  logoutAll: () => {
    return ApiService.post(URLS.logoutAll);
  },

  getSessions: () => {
    return ApiService.get(URLS.sessions);
  },

  revokeSession: (sessionId) => {
    return ApiService.delete(URLS.revokeSession(sessionId));
  },
};

export default AuthService;
