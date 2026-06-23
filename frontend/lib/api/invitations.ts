import { apiRequest } from "./client";

export interface Invitation {
  id: number;
  company_id: number;
  invited_email: string;
  role_slug: string | null;
  status: string;
  token: string;
  expires_at: string;
  created_at: string;
}

export async function sendInvitation(email: string, roleSlug?: string): Promise<Invitation> {
  return apiRequest<Invitation>("/invitations/", {
    method: "POST",
    body: { invited_email: email, role_slug: roleSlug || "professional" },
  });
}

export async function listSentInvitations(): Promise<Invitation[]> {
  return apiRequest<Invitation[]>("/invitations/");
}

export async function getPendingInvitations(): Promise<Invitation[]> {
  return apiRequest<Invitation[]>("/invitations/pending");
}

export async function acceptInvitation(token: string): Promise<{ message: string }> {
  return apiRequest(`/invitations/accept/${token}`, { method: "POST" });
}

export async function cancelInvitation(id: number): Promise<{ message: string }> {
  return apiRequest(`/invitations/${id}`, { method: "DELETE" });
}
