import {
  UI_SET_SIDEBAR_COLLAPSED,
  UI_ADD_TOAST,
  UI_REMOVE_TOAST,
  UI_SET_THEME,
} from "../actions/uiActions";

const initialState = {
  sidebarCollapsed: false,
  toasts: [],
  theme: "light",
};

const uiReducer = (state = initialState, action) => {
  switch (action.type) {
    case UI_SET_SIDEBAR_COLLAPSED:
      return { ...state, sidebarCollapsed: action.payload };

    case UI_ADD_TOAST:
      return { ...state, toasts: [...state.toasts, action.payload] };

    case UI_REMOVE_TOAST:
      return {
        ...state,
        toasts: state.toasts.filter((toast) => toast.id !== action.payload),
      };

    case UI_SET_THEME:
      return { ...state, theme: action.payload };

    default:
      return state;
  }
};

export default uiReducer;
