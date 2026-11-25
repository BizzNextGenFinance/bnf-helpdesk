import SlaService from "../../../services/sla.service";

export const SLA_FETCH_REQUEST = "SLA_FETCH_REQUEST";
export const SLA_FETCH_SUCCESS = "SLA_FETCH_SUCCESS";
export const SLA_FETCH_FAILURE = "SLA_FETCH_FAILURE";
export const SLA_CREATE_SUCCESS = "SLA_CREATE_SUCCESS";
export const SLA_UPDATE_SUCCESS = "SLA_UPDATE_SUCCESS";
export const SLA_DELETE_SUCCESS = "SLA_DELETE_SUCCESS";

export const fetchSlaConfigs = (params = {}) => async (dispatch) => {
  dispatch({ type: SLA_FETCH_REQUEST });

  try {
    const response = await SlaService.getAll(params);
    const data = response.data;
    dispatch({
      type: SLA_FETCH_SUCCESS,
      payload: {
        configs: data.data || [],
        pagination: data.pagination || null,
      },
    });
    return data;
  } catch (error) {
    dispatch({ type: SLA_FETCH_FAILURE, payload: error.message });
    throw error;
  }
};

export const createSlaConfig = (slaData) => async (dispatch) => {
  const response = await SlaService.create(slaData);
  const config = response.data?.data || response.data;
  dispatch({ type: SLA_CREATE_SUCCESS, payload: config });
  return config;
};

export const updateSlaConfig = (id, slaData) => async (dispatch) => {
  const response = await SlaService.update(id, slaData);
  const config = response.data?.data || response.data;
  dispatch({ type: SLA_UPDATE_SUCCESS, payload: config });
  return config;
};

export const deleteSlaConfig = (id) => async (dispatch) => {
  await SlaService.delete(id);
  dispatch({ type: SLA_DELETE_SUCCESS, payload: id });
};
