import { useCallback } from "react";
import { useSelector, useDispatch } from "react-redux";
import {
  fetchCases,
  fetchMyCases,
  fetchUnassignedCases,
  fetchCase,
  selectCase,
  deselectCase,
  fetchMessages,
  fetchNotes,
  fetchHistory,
  updateFilters,
  assignCase,
  escalateCase,
  resolveCase,
  closeCase,
  reopenCase,
  withdrawCase,
  takeoverCase,
  leaveCaseHandover,
  addNote,
  sendMessage,
  markMessagesAsRead,
} from "../redux/actions/caseActions";

export const useCases = () => {
  const dispatch = useDispatch();
  const casesState = useSelector((state) => state.cases) || {};
  const cases = Array.isArray(casesState.cases) ? casesState.cases : [];
  const selectedCaseId = casesState.selectedCaseId;
  const selectedCase = casesState.selectedCase;
  const messages = Array.isArray(casesState.messages) ? casesState.messages : [];
  const notes = Array.isArray(casesState.notes) ? casesState.notes : [];
  const history = Array.isArray(casesState.history) ? casesState.history : [];
  const filters = casesState.filters || {};
  const pagination = casesState.pagination;
  const isLoading = casesState.isLoading || false;
  const isLoadingCase = casesState.isLoadingCase || false;
  const isLoadingMessages = casesState.isLoadingMessages || false;
  const error = casesState.error;

  // Load cases based on current filter
  const loadCases = useCallback(
    (params = {}) => {
      const mergedParams = { ...filters, ...params };

      switch (filters.assignee) {
        case "mine":
          return dispatch(fetchMyCases(mergedParams));
        case "unassigned":
          return dispatch(fetchUnassignedCases(mergedParams));
        default:
          return dispatch(fetchCases(mergedParams));
      }
    },
    [dispatch, filters]
  );

  // Load single case with details and mark messages as read
  const loadCase = useCallback(
    async (caseId) => {
      dispatch(selectCase(caseId));
      await dispatch(fetchCase(caseId));
      // Mark messages as read when agent opens the case
      dispatch(markMessagesAsRead(caseId));
    },
    [dispatch]
  );

  // Load messages for selected case
  const loadMessages = useCallback(
    (caseId) => {
      return dispatch(fetchMessages(caseId || selectedCaseId));
    },
    [dispatch, selectedCaseId]
  );

  // Load notes for selected case
  const loadNotes = useCallback(
    (caseId) => {
      return dispatch(fetchNotes(caseId || selectedCaseId));
    },
    [dispatch, selectedCaseId]
  );

  // Load history for selected case
  const loadHistory = useCallback(
    (caseId) => {
      return dispatch(fetchHistory(caseId || selectedCaseId));
    },
    [dispatch, selectedCaseId]
  );

  // Clear selection
  const clearSelection = useCallback(() => {
    dispatch(deselectCase());
  }, [dispatch]);

  // Update filter
  const setFilter = useCallback(
    (key, value) => {
      dispatch(updateFilters({ [key]: value }));
    },
    [dispatch]
  );

  // Set multiple filters
  const setFilters = useCallback(
    (newFilters) => {
      dispatch(updateFilters(newFilters));
    },
    [dispatch]
  );

  // Case actions
  const assign = useCallback(
    (caseId, agentId) => dispatch(assignCase(caseId, agentId)),
    [dispatch]
  );

  const escalate = useCallback(
    (caseId, reason, escalateTo) => dispatch(escalateCase(caseId, reason, escalateTo)),
    [dispatch]
  );

  const resolve = useCallback(
    (caseId, resolution) => dispatch(resolveCase(caseId, resolution)),
    [dispatch]
  );

  const close = useCallback(
    (caseId, reason) => dispatch(closeCase(caseId, reason)),
    [dispatch]
  );

  const reopen = useCallback(
    (caseId, reason) => dispatch(reopenCase(caseId, reason)),
    [dispatch]
  );

  const withdraw = useCallback(
    (caseId, reason) => dispatch(withdrawCase(caseId, reason)),
    [dispatch]
  );

  const takeover = useCallback(
    (caseId) => dispatch(takeoverCase(caseId)),
    [dispatch]
  );

  const leaveHandover = useCallback(
    (caseId) => dispatch(leaveCaseHandover(caseId)),
    [dispatch]
  );

  const createNote = useCallback(
    (caseId, noteData) => dispatch(addNote(caseId, noteData)),
    [dispatch]
  );

  const send = useCallback(
    (caseId, content, isInternal) => dispatch(sendMessage(caseId, content, isInternal)),
    [dispatch]
  );

  return {
    // State
    cases,
    selectedCaseId,
    selectedCase,
    messages,
    notes,
    history,
    filters,
    pagination,
    isLoading,
    isLoadingCase,
    isLoadingMessages,
    error,

    // Load actions
    loadCases,
    loadCase,
    loadMessages,
    loadNotes,
    loadHistory,
    clearSelection,

    // Filter actions
    setFilter,
    setFilters,

    // Case actions
    assign,
    escalate,
    resolve,
    close,
    reopen,
    withdraw,
    takeover,
    leaveHandover,
    createNote,
    send,
  };
};

export default useCases;
