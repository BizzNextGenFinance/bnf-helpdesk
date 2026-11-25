import ApiService from "./api.service";
import URLS from "../common/utils/apiUrls";
import { buildQueryString } from "../common/utils/helpers";

export const TemplateService = {
  getAll: (params = {}) => {
    const queryString = buildQueryString(params);
    return ApiService.get(`${URLS.templates}${queryString}`);
  },

  getById: (id) => {
    return ApiService.get(URLS.template(id));
  },

  create: (templateData) => {
    return ApiService.post(URLS.templates, { data: templateData });
  },

  update: (id, templateData) => {
    return ApiService.patch(URLS.template(id), { data: templateData });
  },

  delete: (id) => {
    return ApiService.delete(URLS.template(id));
  },

  activate: (id) => {
    return ApiService.post(URLS.templateActivate(id));
  },

  deactivate: (id) => {
    return ApiService.post(URLS.templateDeactivate(id));
  },

  getResponseTemplates: (params = {}) => {
    const queryString = buildQueryString(params);
    return ApiService.get(`${URLS.responseTemplates}${queryString}`);
  },

  getResponseTemplateById: (id) => {
    return ApiService.get(URLS.responseTemplate(id));
  },
};

export default TemplateService;
