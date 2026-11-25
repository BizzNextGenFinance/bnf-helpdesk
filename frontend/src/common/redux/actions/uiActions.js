export const UI_SET_SIDEBAR_COLLAPSED = "UI_SET_SIDEBAR_COLLAPSED";
export const UI_ADD_TOAST = "UI_ADD_TOAST";
export const UI_REMOVE_TOAST = "UI_REMOVE_TOAST";
export const UI_SET_THEME = "UI_SET_THEME";

export const setSidebarCollapsed = (collapsed) => ({
  type: UI_SET_SIDEBAR_COLLAPSED,
  payload: collapsed,
});

export const addToast = (toast) => (dispatch) => {
  const id = Date.now().toString();
  const newToast = { ...toast, id };

  dispatch({ type: UI_ADD_TOAST, payload: newToast });

  const duration = toast.duration || 5000;
  setTimeout(() => {
    dispatch({ type: UI_REMOVE_TOAST, payload: id });
  }, duration);

  return id;
};

export const removeToast = (id) => ({
  type: UI_REMOVE_TOAST,
  payload: id,
});

export const setTheme = (theme) => ({
  type: UI_SET_THEME,
  payload: theme,
});

// Toast helper functions
export const showSuccessToast = (title, message) => addToast({ type: "success", title, message });
export const showErrorToast = (title, message) => addToast({ type: "error", title, message });
export const showWarningToast = (title, message) => addToast({ type: "warning", title, message });
export const showInfoToast = (title, message) => addToast({ type: "info", title, message });

// Generic showToast(message, type) for convenience
export const showToast = (message, type = "info") => addToast({ type, title: message });
