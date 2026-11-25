import {
  AUTH_LOGIN_REQUEST,
  AUTH_LOGIN_SUCCESS,
  AUTH_LOGIN_FAILURE,
  AUTH_LOGOUT,
  AUTH_SET_USER,
  AUTH_CLEAR_ERROR,
  AUTH_INIT_REQUEST,
  AUTH_INIT_COMPLETE,
} from "../actions/authActions";

const initialState = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
  isInitialized: false,
  error: null,
};

const authReducer = (state = initialState, action) => {
  switch (action.type) {
    case AUTH_LOGIN_REQUEST:
      return { ...state, isLoading: true, error: null };

    case AUTH_LOGIN_SUCCESS:
      return {
        ...state,
        isLoading: false,
        isAuthenticated: true,
        user: action.payload.user,
        error: null,
      };

    case AUTH_LOGIN_FAILURE:
      return {
        ...state,
        isLoading: false,
        error: action.payload,
      };

    case AUTH_SET_USER:
      return {
        ...state,
        user: action.payload,
        isAuthenticated: true,
      };

    case AUTH_LOGOUT:
      return initialState;

    case AUTH_CLEAR_ERROR:
      return { ...state, error: null };

    case AUTH_INIT_REQUEST:
      return { ...state, isLoading: true };

    case AUTH_INIT_COMPLETE:
      return { ...state, isLoading: false, isInitialized: true };

    default:
      return state;
  }
};

export default authReducer;
