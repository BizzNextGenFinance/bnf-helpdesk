import CaseService from "../../../services/case.service";
import { showToast } from "./uiActions";

// Action Types
export const CASES_FETCH_REQUEST = "CASES_FETCH_REQUEST";
export const CASES_FETCH_SUCCESS = "CASES_FETCH_SUCCESS";
export const CASES_FETCH_FAILURE = "CASES_FETCH_FAILURE";

export const CASE_FETCH_REQUEST = "CASE_FETCH_REQUEST";
export const CASE_FETCH_SUCCESS = "CASE_FETCH_SUCCESS";
export const CASE_FETCH_FAILURE = "CASE_FETCH_FAILURE";

export const CASE_SELECT = "CASE_SELECT";
export const CASE_DESELECT = "CASE_DESELECT";

export const CASE_UPDATE_SUCCESS = "CASE_UPDATE_SUCCESS";
export const CASE_ASSIGN_SUCCESS = "CASE_ASSIGN_SUCCESS";
export const CASE_ESCALATE_SUCCESS = "CASE_ESCALATE_SUCCESS";
export const CASE_RESOLVE_SUCCESS = "CASE_RESOLVE_SUCCESS";
export const CASE_CLOSE_SUCCESS = "CASE_CLOSE_SUCCESS";
export const CASE_REOPEN_SUCCESS = "CASE_REOPEN_SUCCESS";
export const CASE_WITHDRAW_SUCCESS = "CASE_WITHDRAW_SUCCESS";
export const CASE_HANDOVER_SUCCESS = "CASE_HANDOVER_SUCCESS";

export const MESSAGES_FETCH_REQUEST = "MESSAGES_FETCH_REQUEST";
export const MESSAGES_FETCH_SUCCESS = "MESSAGES_FETCH_SUCCESS";
export const MESSAGES_FETCH_FAILURE = "MESSAGES_FETCH_FAILURE";
export const MESSAGE_ADD = "MESSAGE_ADD";
export const MESSAGE_SEND_SUCCESS = "MESSAGE_SEND_SUCCESS";

export const NOTES_FETCH_SUCCESS = "NOTES_FETCH_SUCCESS";
export const NOTE_ADD_SUCCESS = "NOTE_ADD_SUCCESS";

export const HISTORY_FETCH_SUCCESS = "HISTORY_FETCH_SUCCESS";

export const CASE_FILTERS_UPDATE = "CASE_FILTERS_UPDATE";
export const CASE_FILTERS_RESET = "CASE_FILTERS_RESET";

// Real-time events (from WebSocket)
export const CASE_RECEIVED = "CASE_RECEIVED";
export const CASE_UPDATED_REALTIME = "CASE_UPDATED_REALTIME";
export const MESSAGE_RECEIVED = "MESSAGE_RECEIVED";

// Fetch cases with filters
export const fetchCases = (params = {}) => async (dispatch) => {
  dispatch({ type: CASES_FETCH_REQUEST });
  try {
    const response = await CaseService.getAll(params);
    dispatch({
      type: CASES_FETCH_SUCCESS,
      payload: {
        cases: response.data?.data || response.data?.cases || response.data || [],
        pagination: response.data?.meta?.pagination || response.data?.pagination || null,
      },
    });
    return response;
  } catch (error) {
    dispatch({
      type: CASES_FETCH_FAILURE,
      payload: error.message || "Failed to fetch cases",
    });
    throw error;
  }
};

// Fetch my cases (backend auto-filters for AGENT role)
export const fetchMyCases = (params = {}) => async (dispatch) => {
  dispatch({ type: CASES_FETCH_REQUEST });
  try {
    const response = await CaseService.getMyCases(params);
    dispatch({
      type: CASES_FETCH_SUCCESS,
      payload: {
        cases: response.data?.data || response.data?.cases || response.data || [],
        pagination: response.data?.meta?.pagination || response.data?.pagination || null,
      },
    });
    return response;
  } catch (error) {
    dispatch({
      type: CASES_FETCH_FAILURE,
      payload: error.message || "Failed to fetch cases",
    });
    throw error;
  }
};

// Fetch unassigned cases (requires GRO/ADMIN role)
export const fetchUnassignedCases = (params = {}) => async (dispatch) => {
  dispatch({ type: CASES_FETCH_REQUEST });
  try {
    const response = await CaseService.getUnassigned(params);
    dispatch({
      type: CASES_FETCH_SUCCESS,
      payload: {
        cases: response.data?.data || response.data?.cases || response.data || [],
        pagination: response.data?.meta?.pagination || response.data?.pagination || null,
      },
    });
    return response;
  } catch (error) {
    dispatch({
      type: CASES_FETCH_FAILURE,
      payload: error.message || "Failed to fetch cases",
    });
    throw error;
  }
};

// Fetch escalated cases (requires GRO/ADMIN role)
export const fetchEscalatedCases = (params = {}) => async (dispatch) => {
  dispatch({ type: CASES_FETCH_REQUEST });
  try {
    const response = await CaseService.getEscalated(params);
    dispatch({
      type: CASES_FETCH_SUCCESS,
      payload: {
        cases: response.data?.data || response.data?.cases || response.data || [],
        pagination: response.data?.meta?.pagination || response.data?.pagination || null,
      },
    });
    return response;
  } catch (error) {
    dispatch({
      type: CASES_FETCH_FAILURE,
      payload: error.message || "Failed to fetch cases",
    });
    throw error;
  }
};

// Fetch single case detail
export const fetchCase = (id) => async (dispatch) => {
  dispatch({ type: CASE_FETCH_REQUEST });
  try {
    const response = await CaseService.getById(id);
    dispatch({
      type: CASE_FETCH_SUCCESS,
      payload: response.data?.data || response.data,
    });
    return response;
  } catch (error) {
    dispatch({
      type: CASE_FETCH_FAILURE,
      payload: error.message || "Failed to fetch case",
    });
    throw error;
  }
};

// Select a case
export const selectCase = (caseId) => ({
  type: CASE_SELECT,
  payload: caseId,
});

// Deselect case
export const deselectCase = () => ({
  type: CASE_DESELECT,
});

// Assign case to agent
export const assignCase = (caseId, assigneeId) => async (dispatch) => {
  try {
    const response = await CaseService.assign(caseId, assigneeId);
    const caseData = response.data?.data || response.data;
    dispatch({
      type: CASE_ASSIGN_SUCCESS,
      payload: caseData,
    });
    dispatch(showToast("Case assigned successfully", "success"));
    return response;
  } catch (error) {
    dispatch(showToast(error.message || "Failed to assign case", "error"));
    throw error;
  }
};

// Escalate case
export const escalateCase = (caseId, reason, escalateTo) => async (dispatch) => {
  try {
    const response = await CaseService.escalate(caseId, reason, escalateTo);
    const caseData = response.data?.data || response.data;
    dispatch({
      type: CASE_ESCALATE_SUCCESS,
      payload: caseData,
    });
    dispatch(showToast("Case escalated successfully", "success"));
    return response;
  } catch (error) {
    dispatch(showToast(error.message || "Failed to escalate case", "error"));
    throw error;
  }
};

// Resolve case
export const resolveCase = (caseId, resolution) => async (dispatch) => {
  try {
    const response = await CaseService.resolve(caseId, resolution);
    const caseData = response.data?.data || response.data;
    dispatch({
      type: CASE_RESOLVE_SUCCESS,
      payload: caseData,
    });
    dispatch(showToast("Case resolved successfully", "success"));
    return response;
  } catch (error) {
    dispatch(showToast(error.message || "Failed to resolve case", "error"));
    throw error;
  }
};

// Close case
export const closeCase = (caseId, reason) => async (dispatch) => {
  try {
    const response = await CaseService.close(caseId, reason);
    const caseData = response.data?.data || response.data;
    dispatch({
      type: CASE_CLOSE_SUCCESS,
      payload: caseData,
    });
    dispatch(showToast("Case closed successfully", "success"));
    return response;
  } catch (error) {
    dispatch(showToast(error.message || "Failed to close case", "error"));
    throw error;
  }
};

// Reopen case
export const reopenCase = (caseId, reason) => async (dispatch) => {
  try {
    const response = await CaseService.reopen(caseId, reason);
    const caseData = response.data?.data || response.data;
    dispatch({
      type: CASE_REOPEN_SUCCESS,
      payload: caseData,
    });
    dispatch(showToast("Case reopened successfully", "success"));
    return response;
  } catch (error) {
    dispatch(showToast(error.message || "Failed to reopen case", "error"));
    throw error;
  }
};

// Withdraw case
export const withdrawCase = (caseId, reason) => async (dispatch) => {
  try {
    const response = await CaseService.withdraw(caseId, reason);
    const caseData = response.data?.data || response.data;
    dispatch({
      type: CASE_WITHDRAW_SUCCESS,
      payload: caseData,
    });
    dispatch(showToast("Case withdrawn successfully", "success"));
    return response;
  } catch (error) {
    dispatch(showToast(error.message || "Failed to withdraw case", "error"));
    throw error;
  }
};

// Human handover
export const takeoverCase = (caseId) => async (dispatch) => {
  try {
    const response = await CaseService.takeover(caseId);
    dispatch({ type: CASE_HANDOVER_SUCCESS, payload: response.data.data });
    dispatch(showToast("You have taken over this conversation", "success"));
    return response;
  } catch (error) {
    dispatch(showToast(error.message || "Failed to take over case", "error"));
    throw error;
  }
};

export const leaveCaseHandover = (caseId) => async (dispatch) => {
  try {
    const response = await CaseService.leaveHandover(caseId);
    dispatch({ type: CASE_HANDOVER_SUCCESS, payload: response.data.data });
    dispatch(showToast("You have left the conversation", "success"));
    return response;
  } catch (error) {
    dispatch(showToast(error.message || "Failed to leave case", "error"));
    throw error;
  }
};

// Fetch messages for a case
export const fetchMessages = (caseId) => async (dispatch) => {
  dispatch({ type: MESSAGES_FETCH_REQUEST });
  try {
    const response = await CaseService.getMessages(caseId);
    dispatch({
      type: MESSAGES_FETCH_SUCCESS,
      payload: {
        caseId,
        messages: response.data?.data || response.data?.messages || response.data || [],
      },
    });
    return response;
  } catch (error) {
    dispatch({
      type: MESSAGES_FETCH_FAILURE,
      payload: error.message || "Failed to fetch messages",
    });
    throw error;
  }
};

// Mark messages as read when agent opens a case
export const markMessagesAsRead = (caseId) => async (dispatch, getState) => {
  try {
    await CaseService.markMessagesAsRead(caseId);
    // Update the unread count in the case list
    const { cases, pagination } = getState().cases;
    const updatedCases = cases.map((c) =>
      c.id === caseId ? { ...c, unreadCount: 0 } : c
    );
    dispatch({
      type: CASES_FETCH_SUCCESS,
      payload: { cases: updatedCases, pagination },
    });
  } catch (error) {
    // Silently fail - not critical
    console.error("Failed to mark messages as read:", error);
  }
};

// Send message (with optional file attachment)
export const sendMessage = (caseId, content, isInternal = false, file = null) => async (dispatch) => {
  try {
    const response = await CaseService.sendMessage(caseId, { content, isInternal }, file);
    const message = response.data?.data || response.data;
    dispatch({
      type: MESSAGE_SEND_SUCCESS,
      payload: message,
    });
    return response;
  } catch (error) {
    dispatch(showToast(error.message || "Failed to send message", "error"));
    throw error;
  }
};

// Add message (from WebSocket)
export const addMessage = (message) => ({
  type: MESSAGE_ADD,
  payload: message,
});

// Fetch notes
export const fetchNotes = (caseId) => async (dispatch) => {
  try {
    const response = await CaseService.getNotes(caseId);
    dispatch({
      type: NOTES_FETCH_SUCCESS,
      payload: {
        caseId,
        notes: response.data?.data || response.data?.notes || response.data || [],
      },
    });
    return response;
  } catch (error) {
    dispatch(showToast(error.message || "Failed to fetch notes", "error"));
    throw error;
  }
};

// Add note
export const addNote = (caseId, noteData) => async (dispatch) => {
  try {
    const response = await CaseService.addNote(caseId, noteData);
    dispatch({
      type: NOTE_ADD_SUCCESS,
      payload: response.data,
    });
    dispatch(showToast("Note added successfully", "success"));
    return response;
  } catch (error) {
    dispatch(showToast(error.message || "Failed to add note", "error"));
    throw error;
  }
};

// Fetch case history
export const fetchHistory = (caseId) => async (dispatch) => {
  try {
    const response = await CaseService.getHistory(caseId);
    dispatch({
      type: HISTORY_FETCH_SUCCESS,
      payload: {
        caseId,
        history: response.data?.data || response.data?.history || response.data || [],
      },
    });
    return response;
  } catch (error) {
    dispatch(showToast(error.message || "Failed to fetch case history", "error"));
    throw error;
  }
};

// Update filters
export const updateFilters = (filters) => ({
  type: CASE_FILTERS_UPDATE,
  payload: filters,
});

// Reset filters
export const resetFilters = () => ({
  type: CASE_FILTERS_RESET,
});

// Real-time: New case received
export const caseReceived = (caseData) => ({
  type: CASE_RECEIVED,
  payload: caseData,
});

// Real-time: Case updated
export const caseUpdatedRealtime = (caseData) => ({
  type: CASE_UPDATED_REALTIME,
  payload: caseData,
});

// Real-time: Message received
export const messageReceived = (message) => ({
  type: MESSAGE_RECEIVED,
  payload: message,
});
