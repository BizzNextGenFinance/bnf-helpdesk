import ApiService from "./api.service";
import URLS from "../common/utils/apiUrls";
import { buildQueryString } from "../common/utils/helpers";

export const SlaService = {
  getAll: (params = {}) => {
    const queryString = buildQueryString(params);
    return ApiService.get(`${URLS.slaConfigs}${queryString}`);
  },

  getById: (id) => {
    return ApiService.get(URLS.slaConfig(id));
  },

  create: (slaData) => {
    return ApiService.post(URLS.slaConfigs, { data: slaData });
  },

  update: (id, slaData) => {
    return ApiService.patch(URLS.slaConfig(id), { data: slaData });
  },

  delete: (id) => {
    return ApiService.delete(URLS.slaConfig(id));
  },

  activate: (id) => {
    return ApiService.post(URLS.slaConfigActivate(id));
  },

  deactivate: (id) => {
    return ApiService.post(URLS.slaConfigDeactivate(id));
  },
};

export default SlaService;
