/**
 * lib/auth-constants.ts - Centralized auth constants
 */

export const AUTH_TOKENS = {
  ACCESS_TOKEN_KEY: "access_token",
  REFRESH_TOKEN_KEY: "refresh_token",
} as const;

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(AUTH_TOKENS.ACCESS_TOKEN_KEY);
}

export function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(AUTH_TOKENS.REFRESH_TOKEN_KEY);
}

export function setTokens(accessToken: string, refreshToken: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(AUTH_TOKENS.ACCESS_TOKEN_KEY, accessToken);
  localStorage.setItem(AUTH_TOKENS.REFRESH_TOKEN_KEY, refreshToken);
}

export function clearTokens(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(AUTH_TOKENS.ACCESS_TOKEN_KEY);
  localStorage.removeItem(AUTH_TOKENS.REFRESH_TOKEN_KEY);
}
