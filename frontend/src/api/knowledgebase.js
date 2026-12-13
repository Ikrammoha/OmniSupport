import api from "./client";

export const knowledgeApi = {
  async list(params = {}) {
    const response = await api.get("articles/", {
      params,
    });

    return response.data;
  },

  async retrieve(id) {
    const response = await api.get(`articles/${id}/`);

    return response.data;
  },

  async categories(params = {}) {
    const response = await api.get("categories/", {
      params,
    });

    return response.data;
  },
};