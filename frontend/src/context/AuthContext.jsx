import { createContext, useEffect, useMemo, useState } from "react";
import apiClient from "../api/client";

const AuthContext = createContext(undefined);

function AuthProvider({ children }) {
  const [token, setToken] = useState(() => {
    if (typeof window === "undefined") {
      return null;
    }
    return window.localStorage.getItem("auth_token");
  });

  const [user, setUser] = useState(() => {
    if (typeof window === "undefined") {
      return null;
    }
    const storedUser = window.localStorage.getItem("auth_user");
    return storedUser ? JSON.parse(storedUser) : null;
  });

  const initializing = false;

  useEffect(() => {
    if (token) {
      apiClient.defaults.headers.common.Authorization = `Bearer ${token}`;
    } else {
      delete apiClient.defaults.headers.common.Authorization;
    }
  }, [token]);

  async function login(email, password) {
    const response = await apiClient.post("/auth/login", { email, password });
    const { user: nextUser, token: nextToken } = response.data;

    setUser(nextUser);
    setToken(nextToken);

    window.localStorage.setItem("auth_token", nextToken);
    window.localStorage.setItem("auth_user", JSON.stringify(nextUser));
  }

  async function register(payload) {
    const response = await apiClient.post("/auth/register", payload);
    const { user: nextUser, token: nextToken } = response.data;

    setUser(nextUser);
    setToken(nextToken);

    window.localStorage.setItem("auth_token", nextToken);
    window.localStorage.setItem("auth_user", JSON.stringify(nextUser));
  }

  function logout() {
    setUser(null);
    setToken(null);
    window.localStorage.removeItem("auth_token");
    window.localStorage.removeItem("auth_user");
  }

  const value = useMemo(
    () => ({
      user,
      token,
      initializing,
      login,
      register,
      logout,
      isAuthenticated: Boolean(user && token),
    }),
    [user, token, initializing],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export { AuthContext, AuthProvider };
