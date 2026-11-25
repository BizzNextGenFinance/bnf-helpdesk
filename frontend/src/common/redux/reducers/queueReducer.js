import {
  QUEUES_FETCH_REQUEST,
  QUEUES_FETCH_SUCCESS,
  QUEUES_FETCH_FAILURE,
  QUEUE_CREATE_SUCCESS,
  QUEUE_UPDATE_SUCCESS,
  QUEUE_DELETE_SUCCESS,
} from "../actions/queueActions";

const initialState = {
  queues: [],
  pagination: null,
  isLoading: false,
  error: null,
};

const queueReducer = (state = initialState, action) => {
  switch (action.type) {
    case QUEUES_FETCH_REQUEST:
      return { ...state, isLoading: true, error: null };

    case QUEUES_FETCH_SUCCESS:
      return {
        ...state,
        isLoading: false,
        queues: action.payload.queues,
        pagination: action.payload.pagination,
        error: null,
      };

    case QUEUES_FETCH_FAILURE:
      return { ...state, isLoading: false, error: action.payload };

    case QUEUE_CREATE_SUCCESS:
      return {
        ...state,
        queues: [action.payload, ...state.queues],
      };

    case QUEUE_UPDATE_SUCCESS:
      return {
        ...state,
        queues: state.queues.map((queue) =>
          queue.id === action.payload.id ? action.payload : queue
        ),
      };

    case QUEUE_DELETE_SUCCESS:
      return {
        ...state,
        queues: state.queues.filter((queue) => queue.id !== action.payload),
      };

    default:
      return state;
  }
};

export default queueReducer;
