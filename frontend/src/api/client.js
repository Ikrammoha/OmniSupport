import axios from "axios";
import { tokenStorage } from "../utils/tokenStorage";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api/v1/",
  timeout: 15000,
  headers: {
    Accept: "application/json",
  },
});

// Automatically attach the access token.
api.interceptors.request.use((config) => {
  const access = tokenStorage.getAccess();

  if (access) {
    config.headers.Authorization = `Bearer ${access}`;
  }

  return config;
});

let refreshPromise = null;

// Automatically handle expired access tokens.
api.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      originalRequest.url?.includes("auth/login/") ||
      originalRequest.url?.includes("auth/refresh/")
    ) {
      return Promise.reject(error);
    }

    const refresh = tokenStorage.getRefresh();

    if (!refresh) {
      tokenStorage.clear();
      window.dispatchEvent(new Event("auth:expired"));
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      if (!refreshPromise) {
        refreshPromise = axios
          .post(
            `${api.defaults.baseURL}auth/refresh/`,
            { refresh },
            { timeout: 15000 }
          )
          .then((response) => {
            tokenStorage.setAccess(response.data.access);
            return response.data.access;
          })
          .finally(() => {
            refreshPromise = null;
          });
      }

      const access = await refreshPromise;

      originalRequest.headers.Authorization = `Bearer ${access}`;

      return api(originalRequest);
    } catch (refreshError) {
      tokenStorage.clear();
      window.dispatchEvent(new Event("auth:expired"));

      return Promise.reject(refreshError);
    }
  }
);

export default api;