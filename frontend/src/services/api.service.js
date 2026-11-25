import axios from "axios";
import URLS from "../common/utils/apiUrls";

const commonOptions = {
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
};

const axiosInstance = axios.create(commonOptions);

// Response interceptor for token refresh
axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Skip auth refresh for certain endpoints
    const skipPaths = ["/login", "/logout", "/refresh", "/signup"];
    const requestUrl = originalRequest.url || "";
    const shouldSkip = skipPaths.some((p) => requestUrl.includes(p));

    if (error.response?.status === 401 && !originalRequest._authRetry && !shouldSkip) {
      originalRequest._authRetry = true;

      try {
        // Refresh will set new cookies automatically
        await axios.post(URLS.refresh, {}, { withCredentials: true });
        return axiosInstance(originalRequest);
      } catch (refreshError) {
        window.location.href = "/login";
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(normalizeError(error));
  }
);

function normalizeError(error) {
  const data = error.response?.data;
  const message =
    data?.error?.message ||
    data?.error ||
    data?.message ||
    error.message ||
    "An unexpected error occurred";

  const normalizedError = new Error(message);
  normalizedError.status = error.response?.status;
  normalizedError.code = data?.error?.code || data?.code;
  normalizedError.details = data?.error?.details;
  return normalizedError;
}

export const ApiService = {
  get: (url, options = {}) => {
    return axiosInstance.get(url, { ...commonOptions, ...options });
  },

  post: (url, options = {}) => {
    const { data, ...rest } = options;
    return axiosInstance.post(url, data, { ...commonOptions, ...rest });
  },

  put: (url, options = {}) => {
    const { data, ...rest } = options;
    return axiosInstance.put(url, data, { ...commonOptions, ...rest });
  },

  patch: (url, options = {}) => {
    const { data, ...rest } = options;
    return axiosInstance.patch(url, data, { ...commonOptions, ...rest });
  },

  delete: (url, options = {}) => {
    return axiosInstance.delete(url, { ...commonOptions, ...options });
  },

  postForm: (url, formData, options = {}) => {
    return axiosInstance.post(url, formData, {
      ...commonOptions,
      ...options,
      headers: { ...options.headers },
    });
  },
};

export default ApiService;
