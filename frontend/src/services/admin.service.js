import ApiService from "./api.service";
import URLS from "../common/utils/apiUrls";

export const AdminService = {
  getDashboard: () => {
    return ApiService.get(URLS.adminDashboard);
  },

  // AI Settings (Kill Switch)
  getAISettings: () => {
    return ApiService.get(URLS.adminAISettings);
  },

  toggleAI: (enabled) => {
    return ApiService.put(URLS.adminAISettings, { data: { enabled } });
  },
};

export default AdminService;
