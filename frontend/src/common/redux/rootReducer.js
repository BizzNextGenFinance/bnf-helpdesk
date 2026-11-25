import { combineReducers } from "redux";
import authReducer from "./reducers/authReducer";
import userReducer from "./reducers/userReducer";
import queueReducer from "./reducers/queueReducer";
import categoryReducer from "./reducers/categoryReducer";
import slaReducer from "./reducers/slaReducer";
import templateReducer from "./reducers/templateReducer";
import uiReducer from "./reducers/uiReducer";
import caseReducer from "./reducers/caseReducer";

const rootReducer = combineReducers({
  auth: authReducer,
  users: userReducer,
  queues: queueReducer,
  categories: categoryReducer,
  sla: slaReducer,
  templates: templateReducer,
  ui: uiReducer,
  cases: caseReducer,
});

export default rootReducer;
