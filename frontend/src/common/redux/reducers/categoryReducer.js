import {
  CATEGORIES_FETCH_REQUEST,
  CATEGORIES_FETCH_SUCCESS,
  CATEGORIES_FETCH_FAILURE,
  CATEGORIES_TREE_FETCH_SUCCESS,
  CATEGORY_CREATE_SUCCESS,
  CATEGORY_UPDATE_SUCCESS,
  CATEGORY_DELETE_SUCCESS,
} from "../actions/categoryActions";

const initialState = {
  categories: [],
  tree: [],
  pagination: null,
  isLoading: false,
  error: null,
};

const categoryReducer = (state = initialState, action) => {
  switch (action.type) {
    case CATEGORIES_FETCH_REQUEST:
      return { ...state, isLoading: true, error: null };

    case CATEGORIES_FETCH_SUCCESS:
      return {
        ...state,
        isLoading: false,
        categories: action.payload.categories,
        pagination: action.payload.pagination,
        error: null,
      };

    case CATEGORIES_TREE_FETCH_SUCCESS:
      return {
        ...state,
        isLoading: false,
        tree: action.payload,
        error: null,
      };

    case CATEGORIES_FETCH_FAILURE:
      return { ...state, isLoading: false, error: action.payload };

    case CATEGORY_CREATE_SUCCESS:
      return {
        ...state,
        categories: [action.payload, ...state.categories],
      };

    case CATEGORY_UPDATE_SUCCESS:
      return {
        ...state,
        categories: state.categories.map((cat) =>
          cat.id === action.payload.id ? action.payload : cat
        ),
      };

    case CATEGORY_DELETE_SUCCESS:
      return {
        ...state,
        categories: state.categories.filter((cat) => cat.id !== action.payload),
      };

    default:
      return state;
  }
};

export default categoryReducer;
