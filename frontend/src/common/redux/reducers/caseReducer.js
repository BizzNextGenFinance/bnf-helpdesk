import {
  CASES_FETCH_REQUEST,
  CASES_FETCH_SUCCESS,
  CASES_FETCH_FAILURE,
  CASE_FETCH_REQUEST,
  CASE_FETCH_SUCCESS,
  CASE_FETCH_FAILURE,
  CASE_SELECT,
  CASE_DESELECT,
  CASE_UPDATE_SUCCESS,
  CASE_ASSIGN_SUCCESS,
  CASE_ESCALATE_SUCCESS,
  CASE_RESOLVE_SUCCESS,
  CASE_CLOSE_SUCCESS,
  CASE_REOPEN_SUCCESS,
  CASE_HANDOVER_SUCCESS,
  MESSAGES_FETCH_REQUEST,
  MESSAGES_FETCH_SUCCESS,
  MESSAGES_FETCH_FAILURE,
  MESSAGE_ADD,
  MESSAGE_SEND_SUCCESS,
  NOTES_FETCH_SUCCESS,
  NOTE_ADD_SUCCESS,
  HISTORY_FETCH_SUCCESS,
  CASE_FILTERS_UPDATE,
  CASE_FILTERS_RESET,
  CASE_RECEIVED,
  CASE_UPDATED_REALTIME,
  MESSAGE_RECEIVED,
} from "../actions/caseActions";

const initialFilters = {
  assignee: "mine",
  status: "",
  priority: "",
  search: "",
  queueId: "",
  categoryId: "",
};

const initialState = {
  cases: [],
  selectedCaseId: null,
  selectedCase: null,
  messages: [],
  notes: [],
  history: [],
  filters: { ...initialFilters },
  pagination: null,
  isLoading: false,
  isLoadingCase: false,
  isLoadingMessages: false,
  error: null,
};

const caseReducer = (state = initialState, action) => {
  switch (action.type) {
    // Fetch cases list
    case CASES_FETCH_REQUEST:
      return { ...state, isLoading: true, error: null };

    case CASES_FETCH_SUCCESS:
      return {
        ...state,
        isLoading: false,
        cases: action.payload.cases,
        pagination: action.payload.pagination,
        error: null,
      };

    case CASES_FETCH_FAILURE:
      return { ...state, isLoading: false, error: action.payload };

    // Fetch single case
    case CASE_FETCH_REQUEST:
      return { ...state, isLoadingCase: true };

    case CASE_FETCH_SUCCESS:
      return {
        ...state,
        isLoadingCase: false,
        selectedCase: action.payload,
      };

    case CASE_FETCH_FAILURE:
      return { ...state, isLoadingCase: false, error: action.payload };

    // Select/deselect case
    case CASE_SELECT:
      return { ...state, selectedCaseId: action.payload };

    case CASE_DESELECT:
      return {
        ...state,
        selectedCaseId: null,
        selectedCase: null,
        messages: [],
        notes: [],
        history: [],
      };

    // Case updates
    case CASE_UPDATE_SUCCESS:
    case CASE_ASSIGN_SUCCESS:
    case CASE_ESCALATE_SUCCESS:
    case CASE_RESOLVE_SUCCESS:
    case CASE_CLOSE_SUCCESS:
    case CASE_REOPEN_SUCCESS:
    case CASE_HANDOVER_SUCCESS:
      return {
        ...state,
        cases: state.cases.map((c) =>
          c.id === action.payload.id ? action.payload : c
        ),
        selectedCase:
          state.selectedCase?.id === action.payload.id
            ? action.payload
            : state.selectedCase,
      };

    // Messages
    case MESSAGES_FETCH_REQUEST:
      return { ...state, isLoadingMessages: true };

    case MESSAGES_FETCH_SUCCESS:
      return {
        ...state,
        isLoadingMessages: false,
        messages: action.payload.messages,
      };

    case MESSAGES_FETCH_FAILURE:
      return { ...state, isLoadingMessages: false };

    case MESSAGE_ADD:
    case MESSAGE_SEND_SUCCESS: {
      // Avoid duplicates
      const messageExists = state.messages.some((m) => m.id === action.payload.id);
      if (messageExists) return state;
      return {
        ...state,
        messages: [...state.messages, action.payload],
      };
    }

    // Notes
    case NOTES_FETCH_SUCCESS:
      return { ...state, notes: action.payload.notes };

    case NOTE_ADD_SUCCESS:
      return { ...state, notes: [...state.notes, action.payload] };

    // History
    case HISTORY_FETCH_SUCCESS:
      return { ...state, history: action.payload.history };

    // Filters
    case CASE_FILTERS_UPDATE:
      return {
        ...state,
        filters: { ...state.filters, ...action.payload },
      };

    case CASE_FILTERS_RESET:
      return { ...state, filters: { ...initialFilters } };

    // Real-time events
    case CASE_RECEIVED:
      // Add new case to top of list if it matches current filters
      return {
        ...state,
        cases: [action.payload, ...state.cases],
      };

    case CASE_UPDATED_REALTIME:
      return {
        ...state,
        cases: state.cases.map((c) =>
          c.id === action.payload.id ? { ...c, ...action.payload } : c
        ),
        selectedCase:
          state.selectedCase?.id === action.payload.id
            ? { ...state.selectedCase, ...action.payload }
            : state.selectedCase,
      };

    case MESSAGE_RECEIVED:
      // Only add if message is for the currently selected case
      if (state.selectedCaseId === action.payload.caseId) {
        // Avoid duplicates
        const exists = state.messages.some((m) => m.id === action.payload.id);
        if (!exists) {
          return {
            ...state,
            messages: [...state.messages, action.payload],
          };
        }
      }
      return state;

    default:
      return state;
  }
};

export default caseReducer;
