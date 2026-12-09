import ApiService from "./api.service";
import URLS from "../common/utils/apiUrls";

export const AdminService = {
  getDashboard: () => {
    return ApiService.get(URLS.adminDashboard);
  },
};

export default AdminService;
