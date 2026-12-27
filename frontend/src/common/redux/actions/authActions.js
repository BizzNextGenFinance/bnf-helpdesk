import AuthService from "../../../services/auth.service";
import { TokenStorage } from "../../../services/api.service";

export const AUTH_LOGIN_REQUEST = "AUTH_LOGIN_REQUEST";
export const AUTH_LOGIN_SUCCESS = "AUTH_LOGIN_SUCCESS";
export const AUTH_LOGIN_FAILURE = "AUTH_LOGIN_FAILURE";
export const AUTH_LOGOUT = "AUTH_LOGOUT";
export const AUTH_SET_USER = "AUTH_SET_USER";
export const AUTH_CLEAR_ERROR = "AUTH_CLEAR_ERROR";
export const AUTH_INIT_REQUEST = "AUTH_INIT_REQUEST";
export const AUTH_INIT_COMPLETE = "AUTH_INIT_COMPLETE";

export const login = (email, password) => async (dispatch) => {
  dispatch({ type: AUTH_LOGIN_REQUEST });

  try {
    const response = await AuthService.login(email, password);
    const data = response.data?.data || response.data;

    // Store tokens in localStorage for Authorization header approach
    if (data.accessToken) {
      TokenStorage.setTokens(data.accessToken, data.refreshToken);
    }

    dispatch({ type: AUTH_LOGIN_SUCCESS, payload: data });
    return data;
  } catch (error) {
    dispatch({ type: AUTH_LOGIN_FAILURE, payload: error.message });
    throw error;
  }
};

export const logout = () => async (dispatch) => {
  try {
    await AuthService.logout();
  } catch (error) {
    console.error("Logout error:", error);
  } finally {
    // Clear tokens from localStorage
    TokenStorage.clearTokens();

    dispatch({ type: AUTH_LOGOUT });
    // Redirect to login page
    window.location.href = "/login";
  }
};

export const fetchCurrentUser = () => async (dispatch) => {
  try {
    const response = await AuthService.me();
    const user = response.data?.data || response.data;
    dispatch({ type: AUTH_SET_USER, payload: user });
    return user;
  } catch (error) {
    // Clear tokens if user fetch fails
    TokenStorage.clearTokens();
    dispatch({ type: AUTH_LOGOUT });
    throw error;
  }
};

export const clearAuthError = () => ({
  type: AUTH_CLEAR_ERROR,
});

// Initialize auth on app startup (check if user is already logged in)
export const initAuth = () => async (dispatch) => {
  dispatch({ type: AUTH_INIT_REQUEST });

  try {
    // Check if we have stored tokens
    if (!TokenStorage.hasTokens()) {
      // No tokens stored, user is not logged in
      dispatch({ type: AUTH_INIT_COMPLETE });
      return;
    }

    // Try to fetch current user with stored token
    const response = await AuthService.me();
    const user = response.data?.data || response.data;
    dispatch({ type: AUTH_SET_USER, payload: user });
  } catch {
    // Token invalid or expired - clear tokens
    TokenStorage.clearTokens();
  } finally {
    dispatch({ type: AUTH_INIT_COMPLETE });
  }
};
