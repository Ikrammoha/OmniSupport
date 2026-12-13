import api from "./client";

export const settingsApi = {
  // Category management
  async categories(params = {}) {
    const response = await api.get("categories/", { params });
    return response.data;
  },

  async createCategory(data) {
    const response = await api.post("categories/", data);
    return response.data;
  },

  async updateCategory(id, data) {
    const response = await api.patch(
      `categories/${id}/`,
      data
    );
    return response.data;
  },

  // Priority management
  async priorities(params = {}) {
    const response = await api.get("priorities/", { params });
    return response.data;
  },

  async createPriority(data) {
    const response = await api.post("priorities/", data);
    return response.data;
  },

  async updatePriority(id, data) {
    const response = await api.patch(
      `priorities/${id}/`,
      data
    );
    return response.data;
  },

  // SLA policy management
  async slaPolicies(params = {}) {
    const response = await api.get("sla-policies/", { params });
    return response.data;
  },

  async createSLAPolicy(data) {
    const response = await api.post("sla-policies/", data);
    return response.data;
  },

  async updateSLAPolicy(id, data) {
    const response = await api.patch(
      `sla-policies/${id}/`,
      data
    );
    return response.data;
  },
};