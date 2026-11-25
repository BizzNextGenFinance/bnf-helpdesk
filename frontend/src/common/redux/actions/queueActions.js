import QueueService from "../../../services/queue.service";

export const QUEUES_FETCH_REQUEST = "QUEUES_FETCH_REQUEST";
export const QUEUES_FETCH_SUCCESS = "QUEUES_FETCH_SUCCESS";
export const QUEUES_FETCH_FAILURE = "QUEUES_FETCH_FAILURE";
export const QUEUE_CREATE_SUCCESS = "QUEUE_CREATE_SUCCESS";
export const QUEUE_UPDATE_SUCCESS = "QUEUE_UPDATE_SUCCESS";
export const QUEUE_DELETE_SUCCESS = "QUEUE_DELETE_SUCCESS";

export const fetchQueues = (params = {}) => async (dispatch) => {
  dispatch({ type: QUEUES_FETCH_REQUEST });

  try {
    const response = await QueueService.getAll(params);
    const data = response.data;
    dispatch({
      type: QUEUES_FETCH_SUCCESS,
      payload: {
        queues: data.data || [],
        pagination: data.pagination || null,
      },
    });
    return data;
  } catch (error) {
    dispatch({ type: QUEUES_FETCH_FAILURE, payload: error.message });
    throw error;
  }
};

export const createQueue = (queueData) => async (dispatch) => {
  const response = await QueueService.create(queueData);
  const queue = response.data?.data || response.data;
  dispatch({ type: QUEUE_CREATE_SUCCESS, payload: queue });
  return queue;
};

export const updateQueue = (id, queueData) => async (dispatch) => {
  const response = await QueueService.update(id, queueData);
  const queue = response.data?.data || response.data;
  dispatch({ type: QUEUE_UPDATE_SUCCESS, payload: queue });
  return queue;
};

export const deleteQueue = (id) => async (dispatch) => {
  await QueueService.delete(id);
  dispatch({ type: QUEUE_DELETE_SUCCESS, payload: id });
};

export const activateQueue = (id) => async (dispatch) => {
  const response = await QueueService.activate(id);
  const queue = response.data?.data || response.data;
  dispatch({ type: QUEUE_UPDATE_SUCCESS, payload: queue });
  return queue;
};

export const deactivateQueue = (id) => async (dispatch) => {
  const response = await QueueService.deactivate(id);
  const queue = response.data?.data || response.data;
  dispatch({ type: QUEUE_UPDATE_SUCCESS, payload: queue });
  return queue;
};
