/**
 * lib/api/client.ts — Real HTTP Client for FastAPI Backend
 */
import {
  AUTH_TOKENS,
  getAccessToken,
  getRefreshToken,
  setTokens,
  clearTokens,
} from "@/lib/auth-constants";

// Use relative path to leverage Next.js rewrites (avoids CORS issues)
// This will use the /api rewrite defined in next.config.mjs
const API_BASE_URL = "/api/v1";

export class ApiError extends Error {
  status: number;
  info: any;

  constructor(message: string, status: number, info?: any) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.info = info;
  }
}

// Prevents multiple parallel requests from all firing their own
// /auth/refresh call when the token expires at the same moment.
let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (typeof window === "undefined") return null;

  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
    })
      .then(async (res) => {
        if (!res.ok) return null;
        const data = await res.json();
        setTokens(data.access_token, data.refresh_token);
        return data.access_token as string;
      })
      .catch(() => null)
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

// FIX: Accept an explicit token parameter so the retry path can pass the
// freshly-minted token directly instead of re-reading localStorage.
// Previously the retry called apiRequest() recursively and re-read
// localStorage at the top of the function — which works, but only if
// setTokens() has already completed. Passing the token explicitly makes
// the retry deterministic regardless of timing.
function buildHeaders(
  body: unknown,
  explicitToken?: string,
): Record<string, string> {
  const headers: Record<string, string> = {};

  if (body && !(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  // FIX: also guard against the leftover "mock_token" from the old signin page
  const token =
    explicitToken ??
    (typeof window !== "undefined" ? getAccessToken() : null);

  if (token && token !== "mock_token") {
    headers["Authorization"] = `Bearer ${token}`;
  }

  return headers;
}

export async function apiRequest<T>(
  path: string,
  {
    method = "GET",
    body,
    params,
  }: {
    method?: string;
    body?: unknown;
    params?: Record<string, string | number | boolean>;
  } = {},
  _isRetry = false,
  _retryToken?: string, // FIX: carry the fresh token into the retry
): Promise<T> {
  let url = `${API_BASE_URL}${path}`;

  // Append query params if any
  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null) {
        searchParams.append(key, String(val));
      }
    });
    const queryString = searchParams.toString();
    if (queryString) {
      url += `?${queryString}`;
    }
  }

  const fetchOptions: RequestInit = {
    method,
    headers: buildHeaders(body, _retryToken),
    body:
      body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
  };

  const response = await fetch(url, fetchOptions);

  // Access token expired mid-session — refresh once and retry the request.
  if (response.status === 401 && !_isRetry && path !== "/auth/refresh") {
    const newToken = await refreshAccessToken();
    if (newToken) {
      // FIX: pass newToken explicitly so the retry uses it immediately
      return apiRequest<T>(path, { method, body, params }, true, newToken);
    }
    // Refresh failed too — clear stale tokens so the app can redirect to login.
    if (typeof window !== "undefined") {
      clearTokens();
    }
  }

  if (!response.ok) {
    let errorInfo;
    try {
      errorInfo = await response.json();
    } catch {
      errorInfo = { message: "An unexpected error occurred" };
    }
    throw new ApiError(
      errorInfo.detail?.message || errorInfo.detail || "Request failed",
      response.status,
      errorInfo,
    );
  }

  // Handle empty or 204 responses
  if (response.status === 204) {
    return {} as T;
  }

  try {
    return (await response.json()) as T;
  } catch {
    return {} as unknown as T;
  }
}