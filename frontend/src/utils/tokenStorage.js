export const tokenStorage = {
  getAccess() {
    return sessionStorage.getItem("access_token");
  },

  getRefresh() {
    return sessionStorage.getItem("refresh_token");
  },

  setTokens(access, refresh) {
    sessionStorage.setItem("access_token", access);
    sessionStorage.setItem("refresh_token", refresh);
  },

  setAccess(access) {
    sessionStorage.setItem("access_token", access);
  },

  clear() {
    sessionStorage.removeItem("access_token");
    sessionStorage.removeItem("refresh_token");
  },
};