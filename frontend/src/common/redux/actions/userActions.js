import UserService from "../../../services/user.service";

export const USERS_FETCH_REQUEST = "USERS_FETCH_REQUEST";
export const USERS_FETCH_SUCCESS = "USERS_FETCH_SUCCESS";
export const USERS_FETCH_FAILURE = "USERS_FETCH_FAILURE";
export const USER_CREATE_SUCCESS = "USER_CREATE_SUCCESS";
export const USER_UPDATE_SUCCESS = "USER_UPDATE_SUCCESS";
export const USER_DELETE_SUCCESS = "USER_DELETE_SUCCESS";
export const USERS_CLEAR_ERROR = "USERS_CLEAR_ERROR";

export const fetchUsers = (params = {}) => async (dispatch) => {
  dispatch({ type: USERS_FETCH_REQUEST });

  try {
    const response = await UserService.getAll(params);
    const data = response.data;
    dispatch({
      type: USERS_FETCH_SUCCESS,
      payload: {
        users: data.data || [],
        pagination: data.pagination || null,
      },
    });
    return data;
  } catch (error) {
    dispatch({ type: USERS_FETCH_FAILURE, payload: error.message });
    throw error;
  }
};

export const createUser = (userData) => async (dispatch) => {
  const response = await UserService.create(userData);
  const user = response.data?.data || response.data;
  dispatch({ type: USER_CREATE_SUCCESS, payload: user });
  return user;
};

export const updateUser = (id, userData) => async (dispatch) => {
  const response = await UserService.update(id, userData);
  const user = response.data?.data || response.data;
  dispatch({ type: USER_UPDATE_SUCCESS, payload: user });
  return user;
};

export const deleteUser = (id) => async (dispatch) => {
  await UserService.delete(id);
  dispatch({ type: USER_DELETE_SUCCESS, payload: id });
};

export const activateUser = (id) => async (dispatch) => {
  const response = await UserService.activate(id);
  const user = response.data?.data || response.data;
  dispatch({ type: USER_UPDATE_SUCCESS, payload: user });
  return user;
};

export const deactivateUser = (id) => async (dispatch) => {
  const response = await UserService.deactivate(id);
  const user = response.data?.data || response.data;
  dispatch({ type: USER_UPDATE_SUCCESS, payload: user });
  return user;
};

export const resendInvitation = (id) => async () => {
  await UserService.resendInvitation(id);
};

export const clearUsersError = () => ({
  type: USERS_CLEAR_ERROR,
});
