import ApiService from "./api.service";
import URLS from "../common/utils/apiUrls";
import { buildQueryString } from "../common/utils/helpers";

export const CategoryService = {
  getAll: (params = {}) => {
    const queryString = buildQueryString(params);
    return ApiService.get(`${URLS.categories}${queryString}`);
  },

  getTree: () => {
    return ApiService.get(URLS.categoryTree);
  },

  getById: (id) => {
    return ApiService.get(URLS.category(id));
  },

  create: (categoryData) => {
    return ApiService.post(URLS.categories, { data: categoryData });
  },

  update: (id, categoryData) => {
    return ApiService.patch(URLS.category(id), { data: categoryData });
  },

  delete: (id) => {
    return ApiService.delete(URLS.category(id));
  },

  activate: (id) => {
    return ApiService.post(URLS.categoryActivate(id));
  },

  deactivate: (id) => {
    return ApiService.post(URLS.categoryDeactivate(id));
  },

  // Category Members
  getMembers: (categoryId) => {
    return ApiService.get(URLS.categoryMembers(categoryId));
  },

  addMember: (categoryId, userId) => {
    return ApiService.post(URLS.categoryMembers(categoryId), { data: { userId } });
  },

  removeMember: (categoryId, userId) => {
    return ApiService.delete(URLS.categoryMember(categoryId, userId));
  },

  getAvailableAgents: (categoryId) => {
    return ApiService.get(URLS.categoryAvailableAgents(categoryId));
  },
};

export default CategoryService;
