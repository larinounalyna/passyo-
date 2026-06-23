// types/auth.ts — Passyo auth types (company + professional accounts)

export type AccountType = "company" | "professional";

export interface CompanyProfile {
  id: number;
  name: string;
  email: string;
  registration_number?: string;
  industry?: string;
  size?: string;
}

export interface ProfessionalProfile {
  id: number;
  first_name: string;
  last_name: string;
  profession: string;
  experience_years?: number;
  specialization?: string;
  phone?: string;
  location?: string;
  bio?: string;
}

export interface UserOut {
  id: number;
  email: string;
  account_type: AccountType;
  is_active: boolean;
  is_verified: boolean;
  is_superadmin: boolean;
  company_id?: number;
  avatar_url?: string;
  created_at: string;
  company?: CompanyProfile;
  professional_profile?: ProfessionalProfile;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface LoginPayload {
  email: string;
  password: string;
  account_type: AccountType;
}

export interface CompanyRegisterPayload {
  email: string;
  password: string;
  company_name: string;
  company_email: string;
  registration_number?: string;
  industry?: string;
  size?: string;
}

export interface ProfessionalRegisterPayload {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  profession: string;
  phone?: string;
  experience_years?: number;
  specialization?: string;
}

export interface RegisterResponse {
  user_id: number;
  message: string;
  email_sent?: boolean;
  dev_verification_code?: string;
}