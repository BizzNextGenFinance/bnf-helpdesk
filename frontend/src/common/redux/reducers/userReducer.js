import {
  USERS_FETCH_REQUEST,
  USERS_FETCH_SUCCESS,
  USERS_FETCH_FAILURE,
  USER_CREATE_SUCCESS,
  USER_UPDATE_SUCCESS,
  USER_DELETE_SUCCESS,
  USERS_CLEAR_ERROR,
} from "../actions/userActions";

const initialState = {
  users: [],
  pagination: null,
  isLoading: false,
  error: null,
};

const userReducer = (state = initialState, action) => {
  switch (action.type) {
    case USERS_FETCH_REQUEST:
      return { ...state, isLoading: true, error: null };

    case USERS_FETCH_SUCCESS:
      return {
        ...state,
        isLoading: false,
        users: action.payload.users,
        pagination: action.payload.pagination,
        error: null,
      };

    case USERS_FETCH_FAILURE:
      return { ...state, isLoading: false, error: action.payload };

    case USER_CREATE_SUCCESS:
      return {
        ...state,
        users: [action.payload, ...state.users],
      };

    case USER_UPDATE_SUCCESS:
      return {
        ...state,
        users: state.users.map((user) =>
          user.id === action.payload.id ? action.payload : user
        ),
      };

    case USER_DELETE_SUCCESS:
      return {
        ...state,
        users: state.users.filter((user) => user.id !== action.payload),
      };

    case USERS_CLEAR_ERROR:
      return { ...state, error: null };

    default:
      return state;
  }
};

export default userReducer;
