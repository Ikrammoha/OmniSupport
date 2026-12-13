import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import { authApi } from "../api/auth";
import { tokenStorage } from "../utils/tokenStorage";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function initializeAuth() {
      try {
        if (tokenStorage.getAccess() || tokenStorage.getRefresh()) {
          const currentUser = await authApi.me();
          setUser(currentUser);
        }
      } catch {
        tokenStorage.clear();
        setUser(null);
      } finally {
        setLoading(false);
      }
    }

    function handleExpiredSession() {
      tokenStorage.clear();
      setUser(null);
    }

    window.addEventListener("auth:expired", handleExpiredSession);

    initializeAuth();

    return () => {
      window.removeEventListener(
        "auth:expired",
        handleExpiredSession
      );
    };
  }, []);

  async function login(username, password) {
    try {
      const tokens = await authApi.login(username, password);

      tokenStorage.setTokens(tokens.access, tokens.refresh);

      const currentUser = await authApi.me();

      setUser(currentUser);

      return currentUser;
    } catch (error) {
      tokenStorage.clear();
      setUser(null);
      throw error;
    }
  }

  function logout() {
    tokenStorage.clear();
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
}