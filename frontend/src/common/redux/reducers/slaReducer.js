import {
  SLA_FETCH_REQUEST,
  SLA_FETCH_SUCCESS,
  SLA_FETCH_FAILURE,
  SLA_CREATE_SUCCESS,
  SLA_UPDATE_SUCCESS,
  SLA_DELETE_SUCCESS,
} from "../actions/slaActions";

const initialState = {
  configs: [],
  pagination: null,
  isLoading: false,
  error: null,
};

const slaReducer = (state = initialState, action) => {
  switch (action.type) {
    case SLA_FETCH_REQUEST:
      return { ...state, isLoading: true, error: null };

    case SLA_FETCH_SUCCESS:
      return {
        ...state,
        isLoading: false,
        configs: action.payload.configs,
        pagination: action.payload.pagination,
        error: null,
      };

    case SLA_FETCH_FAILURE:
      return { ...state, isLoading: false, error: action.payload };

    case SLA_CREATE_SUCCESS:
      return {
        ...state,
        configs: [action.payload, ...state.configs],
      };

    case SLA_UPDATE_SUCCESS:
      return {
        ...state,
        configs: state.configs.map((config) =>
          config.id === action.payload.id ? action.payload : config
        ),
      };

    case SLA_DELETE_SUCCESS:
      return {
        ...state,
        configs: state.configs.filter((config) => config.id !== action.payload),
      };

    default:
      return state;
  }
};

export default slaReducer;
