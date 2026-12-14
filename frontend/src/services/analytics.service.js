import ApiService from "./api.service";
import URLS from "../common/utils/apiUrls";

export const AnalyticsService = {
  getComplaintPatterns: (forceRefresh = false) => {
    const url = forceRefresh
      ? `${URLS.complaintPatterns}?refresh=true`
      : URLS.complaintPatterns;
    return ApiService.get(url);
  },

  refreshPatterns: () => {
    return ApiService.post(URLS.complaintPatternsRefresh);
  },
};

export default AnalyticsService;
