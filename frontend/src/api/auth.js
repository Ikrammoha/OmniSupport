import api from "./client";

export const authApi = {
  async login(username, password) {
    const response = await api.post("auth/login/", {
      username,
      password,
    });

    return response.data;
  },

  async me() {
    const response = await api.get("auth/me/");
    return response.data;
  },

  async refresh(refreshToken) {
    const response = await api.post("auth/refresh/", {
      refresh: refreshToken,
    });

    return response.data;
  },
};