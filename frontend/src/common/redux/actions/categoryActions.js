import CategoryService from "../../../services/category.service";

export const CATEGORIES_FETCH_REQUEST = "CATEGORIES_FETCH_REQUEST";
export const CATEGORIES_FETCH_SUCCESS = "CATEGORIES_FETCH_SUCCESS";
export const CATEGORIES_FETCH_FAILURE = "CATEGORIES_FETCH_FAILURE";
export const CATEGORIES_TREE_FETCH_SUCCESS = "CATEGORIES_TREE_FETCH_SUCCESS";
export const CATEGORY_CREATE_SUCCESS = "CATEGORY_CREATE_SUCCESS";
export const CATEGORY_UPDATE_SUCCESS = "CATEGORY_UPDATE_SUCCESS";
export const CATEGORY_DELETE_SUCCESS = "CATEGORY_DELETE_SUCCESS";

export const fetchCategories = (params = {}) => async (dispatch) => {
  dispatch({ type: CATEGORIES_FETCH_REQUEST });

  try {
    const response = await CategoryService.getAll(params);
    const data = response.data;
    dispatch({
      type: CATEGORIES_FETCH_SUCCESS,
      payload: {
        categories: data.data || [],
        pagination: data.pagination || null,
      },
    });
    return data;
  } catch (error) {
    dispatch({ type: CATEGORIES_FETCH_FAILURE, payload: error.message });
    throw error;
  }
};

export const fetchCategoryTree = () => async (dispatch) => {
  dispatch({ type: CATEGORIES_FETCH_REQUEST });

  try {
    const response = await CategoryService.getTree();
    const categories = response.data?.data || response.data || [];
    dispatch({ type: CATEGORIES_TREE_FETCH_SUCCESS, payload: categories });
    return categories;
  } catch (error) {
    dispatch({ type: CATEGORIES_FETCH_FAILURE, payload: error.message });
    throw error;
  }
};

export const createCategory = (categoryData) => async (dispatch) => {
  const response = await CategoryService.create(categoryData);
  const category = response.data?.data || response.data;
  dispatch({ type: CATEGORY_CREATE_SUCCESS, payload: category });
  return category;
};

export const updateCategory = (id, categoryData) => async (dispatch) => {
  const response = await CategoryService.update(id, categoryData);
  const category = response.data?.data || response.data;
  dispatch({ type: CATEGORY_UPDATE_SUCCESS, payload: category });
  return category;
};

export const deleteCategory = (id) => async (dispatch) => {
  await CategoryService.delete(id);
  dispatch({ type: CATEGORY_DELETE_SUCCESS, payload: id });
};
