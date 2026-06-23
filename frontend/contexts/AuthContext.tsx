"use client";

/**
 * contexts/AuthContext.tsx — Passyo Auth Context
 *
 * Replaces the old HR-system AuthContext with the Passyo company/professional model.
 * Token key: "access_token" (matches lib/api/client.ts)
 */

import React, { createContext, useContext, useEffect, useState } from "react";
import { UserOut, AccountType } from "@/types/auth";
import { getMe, loginUser, logoutUser, refreshTokens } from "@/lib/api/auth";
import {
  AUTH_TOKENS,
  getAccessToken,
  getRefreshToken,
  setTokens,
  clearTokens,
} from "@/lib/auth-constants";

interface AuthContextType {
  user: UserOut | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  error: string | null;
  /** Log in as company or professional. Stores tokens and sets user. */
  login: (
    email: string,
    password: string,
    accountType: AccountType,
  ) => Promise<UserOut>;
  logout: () => Promise<void>;
  /** Call after email verification to persist tokens and load user. */
  setTokensAndLoad: (
    accessToken: string,
    refreshToken: string,
  ) => Promise<UserOut>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserOut | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Restore session on mount
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const token = getAccessToken();
        if (!token) return;

        const profile = await getMe();
        setUser(profile);
      } catch {
        // Token expired — try refresh
        try {
          const refreshToken = getRefreshToken();
          if (refreshToken) {
            const tokens = await refreshTokens(refreshToken);
            setTokens(tokens.access_token, tokens.refresh_token);
            const profile = await getMe();
            setUser(profile);
          }
        } catch {
          clearTokens();
          setUser(null);
        }
      } finally {
        setIsLoading(false);
      }
    };
    restoreSession();
  }, []);

  const login = async (
    email: string,
    password: string,
    accountType: AccountType,
  ): Promise<UserOut> => {
    setError(null);
    const tokens = await loginUser(email, password, accountType);
    setTokens(tokens.access_token, tokens.refresh_token);
    const profile = await getMe();
    setUser(profile);
    return profile;
  };

  const setTokensAndLoad = async (
    accessToken: string,
    refreshToken: string,
  ): Promise<UserOut> => {
    setTokens(accessToken, refreshToken);
    const profile = await getMe();
    setUser(profile);
    return profile;
  };

  const logout = async () => {
    try {
      const refreshToken = getRefreshToken();
      if (refreshToken) await logoutUser(refreshToken);
    } catch {
      // best-effort
    } finally {
      clearTokens();
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        error,
        login,
        logout,
        setTokensAndLoad,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
