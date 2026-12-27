import axios from "axios";
import URLS from "../common/utils/apiUrls";

const TOKEN_KEYS = {
  ACCESS: "bnf_access_token",
  REFRESH: "bnf_refresh_token",
};

// Token storage helpers
export const TokenStorage = {
  getAccessToken: () => localStorage.getItem(TOKEN_KEYS.ACCESS),
  getRefreshToken: () => localStorage.getItem(TOKEN_KEYS.REFRESH),

  setTokens: (accessToken, refreshToken) => {
    if (accessToken) localStorage.setItem(TOKEN_KEYS.ACCESS, accessToken);
    if (refreshToken) localStorage.setItem(TOKEN_KEYS.REFRESH, refreshToken);
  },

  clearTokens: () => {
    localStorage.removeItem(TOKEN_KEYS.ACCESS);
    localStorage.removeItem(TOKEN_KEYS.REFRESH);
  },

  hasTokens: () => !!localStorage.getItem(TOKEN_KEYS.ACCESS),
};

const commonOptions = {
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
};

// Auth error codes from backend
const AUTH_ERROR_CODES = {
  NOT_AUTHENTICATED: "AE-401",
  TOKEN_EXPIRED: "AE-1002",
  TOKEN_INVALID: "AE-1003",
};

const axiosInstance = axios.create(commonOptions);

// Request interceptor - add Authorization header
axiosInstance.interceptors.request.use(
  (config) => {
    const token = TokenStorage.getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for automatic token refresh
axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const errorCode = error.response?.data?.code;

    // Only attempt refresh if the error is specifically "token expired" (AE-1002)
    const isTokenExpired = errorCode === AUTH_ERROR_CODES.TOKEN_EXPIRED;

    if (isTokenExpired && !originalRequest._authRetry) {
      originalRequest._authRetry = true;

      try {
        const refreshToken = TokenStorage.getRefreshToken();

        if (!refreshToken) {
          throw new Error("No refresh token available");
        }

        // Call refresh endpoint with refresh token in body
        const response = await axios.post(
          URLS.refresh,
          { refreshToken },
          { withCredentials: true }
        );

        const data = response.data?.data || response.data;

        // Store new tokens
        TokenStorage.setTokens(data.accessToken, data.refreshToken);

        // Update the original request with new token
        originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;

        // Retry the original request
        return axiosInstance(originalRequest);
      } catch (refreshError) {
        // Refresh failed - clear tokens and redirect to login
        TokenStorage.clearTokens();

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
    const token = TokenStorage.getAccessToken();
    return axios.post(url, formData, {
      withCredentials: true,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      ...options,
    });
  },
};

export default ApiService;
