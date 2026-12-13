import api from "./client";

export const reportsApi = {
  async serviceMetrics() {
    const response = await api.get(
      "reports/service-metrics/"
    );
    return response.data;
  },
};