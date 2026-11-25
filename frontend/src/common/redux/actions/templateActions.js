import TemplateService from "../../../services/template.service";

export const TEMPLATES_FETCH_REQUEST = "TEMPLATES_FETCH_REQUEST";
export const TEMPLATES_FETCH_SUCCESS = "TEMPLATES_FETCH_SUCCESS";
export const TEMPLATES_FETCH_FAILURE = "TEMPLATES_FETCH_FAILURE";
export const TEMPLATE_CREATE_SUCCESS = "TEMPLATE_CREATE_SUCCESS";
export const TEMPLATE_UPDATE_SUCCESS = "TEMPLATE_UPDATE_SUCCESS";
export const TEMPLATE_DELETE_SUCCESS = "TEMPLATE_DELETE_SUCCESS";

export const fetchTemplates = (params = {}) => async (dispatch) => {
  dispatch({ type: TEMPLATES_FETCH_REQUEST });

  try {
    const response = await TemplateService.getAll(params);
    const data = response.data;
    dispatch({
      type: TEMPLATES_FETCH_SUCCESS,
      payload: {
        templates: data.data || [],
        pagination: data.pagination || null,
      },
    });
    return data;
  } catch (error) {
    dispatch({ type: TEMPLATES_FETCH_FAILURE, payload: error.message });
    throw error;
  }
};

export const createTemplate = (templateData) => async (dispatch) => {
  const response = await TemplateService.create(templateData);
  const template = response.data?.data || response.data;
  dispatch({ type: TEMPLATE_CREATE_SUCCESS, payload: template });
  return template;
};

export const updateTemplate = (id, templateData) => async (dispatch) => {
  const response = await TemplateService.update(id, templateData);
  const template = response.data?.data || response.data;
  dispatch({ type: TEMPLATE_UPDATE_SUCCESS, payload: template });
  return template;
};

export const deleteTemplate = (id) => async (dispatch) => {
  await TemplateService.delete(id);
  dispatch({ type: TEMPLATE_DELETE_SUCCESS, payload: id });
};
