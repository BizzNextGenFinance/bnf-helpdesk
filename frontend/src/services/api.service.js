import axios from "axios";
import URLS from "../common/utils/apiUrls";

const commonOptions = {
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
};

// Auth error codes from backend
const AUTH_ERROR_CODES = {
  NOT_AUTHENTICATED: "AE-401",   // No token provided
  TOKEN_EXPIRED: "AE-1002",      // Access token expired (refresh possible)
  TOKEN_INVALID: "AE-1003",      // Invalid or revoked token
};

const axiosInstance = axios.create(commonOptions);

// Response interceptor for automatic token refresh
axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const errorCode = error.response?.data?.code;

    // Only attempt refresh if the error is specifically "token expired" (AE-1002)
    // Other 401s like "not authenticated" (AE-401) should NOT trigger refresh
    const isTokenExpired = errorCode === AUTH_ERROR_CODES.TOKEN_EXPIRED;

    if (isTokenExpired && !originalRequest._authRetry) {
      originalRequest._authRetry = true;

      try {
        // Refresh will set new cookies automatically
        await axios.post(URLS.refresh, {}, { withCredentials: true });
        // Retry the original request with refreshed token
        return axiosInstance(originalRequest);
      } catch (refreshError) {
        // Refresh failed — redirect to login if not already there
        const isOnLogin = window.location.pathname === "/login";
        if (!isOnLogin) {
          window.location.href = "/login";
        }
        return Promise.reject(normalizeError(refreshError));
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
  normalizedError.code = data?.code;
  normalizedError.details = data?.errors;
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
    return axios.post(url, formData, {
      withCredentials: true,
      ...options,
    });
  },
};

export default ApiService;
