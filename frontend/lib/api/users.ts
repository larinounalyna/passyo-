import { apiRequest } from "./client";
import { UserOut } from "@/types/auth";

export interface ProfileUpdatePayload {
  avatar_url?: string;
  first_name?: string;
  last_name?: string;
  profession?: string;
  phone?: string;
  bio?: string;
  location?: string;
  company_name?: string;
  company_phone?: string;
  industry?: string;
}

export async function updateProfile(data: ProfileUpdatePayload): Promise<UserOut> {
  return apiRequest<UserOut>("/users/me", { method: "PATCH", body: data });
}

export async function getCompanyMembers(): Promise<UserOut[]> {
  return apiRequest<UserOut[]>("/users/");
}
