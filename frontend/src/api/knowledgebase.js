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

  async create(data) {
    const response = await api.post("articles/", data);

    return response.data;
  },

  async update(id, data) {
    const response = await api.patch(
      `articles/${id}/`,
      data
    );

    return response.data;
  },

  async publish(id) {
    const response = await api.post(
      `articles/${id}/publish/`
    );

    return response.data;
  },

  async unpublish(id) {
    const response = await api.post(
      `articles/${id}/unpublish/`
    );

    return response.data;
  },
};