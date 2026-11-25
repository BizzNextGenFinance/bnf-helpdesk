import {
  TEMPLATES_FETCH_REQUEST,
  TEMPLATES_FETCH_SUCCESS,
  TEMPLATES_FETCH_FAILURE,
  TEMPLATE_CREATE_SUCCESS,
  TEMPLATE_UPDATE_SUCCESS,
  TEMPLATE_DELETE_SUCCESS,
} from "../actions/templateActions";

const initialState = {
  templates: [],
  pagination: null,
  isLoading: false,
  error: null,
};

const templateReducer = (state = initialState, action) => {
  switch (action.type) {
    case TEMPLATES_FETCH_REQUEST:
      return { ...state, isLoading: true, error: null };

    case TEMPLATES_FETCH_SUCCESS:
      return {
        ...state,
        isLoading: false,
        templates: action.payload.templates,
        pagination: action.payload.pagination,
        error: null,
      };

    case TEMPLATES_FETCH_FAILURE:
      return { ...state, isLoading: false, error: action.payload };

    case TEMPLATE_CREATE_SUCCESS:
      return {
        ...state,
        templates: [action.payload, ...state.templates],
      };

    case TEMPLATE_UPDATE_SUCCESS:
      return {
        ...state,
        templates: state.templates.map((template) =>
          template.id === action.payload.id ? action.payload : template
        ),
      };

    case TEMPLATE_DELETE_SUCCESS:
      return {
        ...state,
        templates: state.templates.filter((template) => template.id !== action.payload),
      };

    default:
      return state;
  }
};

export default templateReducer;
