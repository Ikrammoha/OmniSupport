import api from "./client";

export const usersApi = {
  async register(payload) {
    const response = await api.post("auth/register/", payload);
    return response.data;
  },

  async list(params = {}) {
    const response = await api.get("auth/users/", { params });
    return response.data;
  },

  async create(payload) {
    const response = await api.post("auth/users/", payload);
    return response.data;
  },

  async update(id, payload) {
    const response = await api.patch(`auth/users/${id}/`, payload);
    return response.data;
  },

  async resetPassword(id, payload) {
    const response = await api.post(
      `auth/users/${id}/reset-password/`,
      payload
    );
    return response.data;
  },
};

export function getAccountError(error) {
  const data = error.response?.data;

  if (!data) {
    return "Unable to connect. Please try again.";
  }

  if (typeof data.detail === "string") {
    return data.detail;
  }

  return Object.entries(data)
    .map(([field, messages]) => {
      const label = field.replaceAll("_", " ");
      return `${label}: ${
        Array.isArray(messages) ? messages.join(" ") : messages
      }`;
    })
    .join(" ");
}
