import api from "./api.service";

const ExecutiveService = {
  getMetrics: (period = 30, refresh = false) => {
    return api.get(`/executive/metrics?period=${period}&refresh=${refresh}`);
  },

  refreshMetrics: () => {
    return api.post("/executive/refresh");
  },
};

export default ExecutiveService;
