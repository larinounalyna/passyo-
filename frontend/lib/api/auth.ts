// lib/api/auth.ts — Passyo auth API calls
import { apiRequest } from "./client";
import {
  UserOut,
  TokenResponse,
  AccountType,
  CompanyRegisterPayload,
  ProfessionalRegisterPayload,
} from "@/types/auth";

export async function getMe(): Promise<UserOut> {
  return apiRequest<UserOut>("/auth/me");
}

export async function loginUser(
  email: string,
  password: string,
  accountType: AccountType
): Promise<TokenResponse> {
  return apiRequest<TokenResponse>("/auth/login", {
    method: "POST",
    body: { email, password, account_type: accountType },
  });
}

export async function registerCompany(
  data: CompanyRegisterPayload
): Promise<{ user_id: number; message: string }> {
  return apiRequest("/auth/register/company", { method: "POST", body: data });
}

export async function registerProfessional(
  data: ProfessionalRegisterPayload
): Promise<{ user_id: number; message: string }> {
  return apiRequest("/auth/register/professional", { method: "POST", body: data });
}

export async function verifyEmail(
  userId: number,
  code: string
): Promise<TokenResponse> {
  return apiRequest<TokenResponse>("/auth/verify-email", {
    method: "POST",
    body: { user_id: userId, code },
  });
}

export async function resendVerification(email: string): Promise<{ message: string }> {
  return apiRequest("/auth/resend-verification", {
    method: "POST",
    body: { email },
  });
}

export async function forgotPassword(email: string): Promise<{ message: string }> {
  return apiRequest("/auth/forgot-password", {
    method: "POST",
    body: { email },
  });
}

export async function resetPassword(
  token: string,
  newPassword: string
): Promise<{ message: string }> {
  return apiRequest("/auth/reset-password", {
    method: "POST",
    body: { token, new_password: newPassword },
  });
}

export async function refreshTokens(
  refreshToken: string
): Promise<TokenResponse> {
  return apiRequest<TokenResponse>("/auth/refresh", {
    method: "POST",
    body: { refresh_token: refreshToken },
  });
}

export async function logoutUser(refreshToken: string): Promise<void> {
  await apiRequest("/auth/logout", {
    method: "POST",
    body: { refresh_token: refreshToken },
  });
}
