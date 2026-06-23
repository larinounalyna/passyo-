/**
 * lib/api/teams.ts — Teams API client (wired to FastAPI backend)
 */
import { apiRequest } from "./client";

// ─── Types ─────────────────────────────────────────────────────────────────

export interface TeamMemberUserInfo {
  id: number;
  email: string;
  avatar_url?: string;
  first_name?: string;
  last_name?: string;
  full_name?: string;
  profession?: string;
}

export interface TeamMemberOut {
  id: number;
  team_id: number;
  user_id: number;
  role?: string;
  is_admin: boolean;
  joined_at: string;
  user?: TeamMemberUserInfo;
}

export interface TeamOut {
  id: number;
  name: string;
  username?: string;
  focus?: string;
  company_id?: number;
  department?: string;
  location?: string;
  lead_id?: number;
  status: "Active" | "On Hold" | "Planning";
  created_at: string;
  updated_at: string;
  member_count: number;
  project_count: number;
}

export interface TeamDetailOut extends TeamOut {
  members: TeamMemberOut[];
}

export interface TeamCreate {
  name: string;
  username?: string;
  focus?: string;
  department?: string;
  location?: string;
  lead_id?: number;
  status?: "Active" | "On Hold" | "Planning";
}

export interface TeamUpdate extends Partial<TeamCreate> {}

export interface TeamMemberCreate {
  user_id: number;
  role?: string;
  is_admin?: boolean;
}

export interface TeamMemberUpdate {
  role?: string;
  is_admin?: boolean;
}

export interface TeamMemberInviteByEmail {
  email: string;
  role?: string;
}

export interface TeamMemberInvitationOut {
  id: number;
  team_id: number;
  invited_email: string;
  role?: string;
  status: string;
  expires_at: string;
  created_at: string;
}

export interface UserSearchResult {
  id: number;
  email: string;
  full_name?: string;
  profession?: string;
  avatar_url?: string;
  is_already_member: boolean;
}

// ─── Teams CRUD ─────────────────────────────────────────────────────────────

export async function getTeams(): Promise<TeamOut[]> {
  return apiRequest<TeamOut[]>("/teams/");
}

export async function getTeam(id: number): Promise<TeamDetailOut> {
  return apiRequest<TeamDetailOut>(`/teams/${id}`);
}

export async function createTeam(data: TeamCreate): Promise<TeamDetailOut> {
  return apiRequest<TeamDetailOut>("/teams/", {
    method: "POST",
    body: data,
  });
}

export async function updateTeam(id: number, data: TeamUpdate): Promise<TeamOut> {
  return apiRequest<TeamOut>(`/teams/${id}`, {
    method: "PUT",
    body: data,
  });
}

export async function deleteTeam(id: number): Promise<void> {
  return apiRequest<void>(`/teams/${id}`, { method: "DELETE" });
}

export async function searchTeams(q: string): Promise<TeamOut[]> {
  return apiRequest<TeamOut[]>("/teams/search", { params: { q } });
}

// ─── Team Members ──────────────────────────────────────────────────────────

export async function getTeamMembers(teamId: number): Promise<TeamMemberOut[]> {
  return apiRequest<TeamMemberOut[]>(`/teams/${teamId}/members`);
}

export async function addTeamMember(
  teamId: number,
  data: TeamMemberCreate,
): Promise<TeamMemberOut> {
  return apiRequest<TeamMemberOut>(`/teams/${teamId}/members`, {
    method: "POST",
    body: data,
  });
}

export async function updateTeamMember(
  teamId: number,
  userId: number,
  data: TeamMemberUpdate,
): Promise<TeamMemberOut> {
  return apiRequest<TeamMemberOut>(`/teams/${teamId}/members/${userId}`, {
    method: "PATCH",
    body: data,
  });
}

export async function removeTeamMember(teamId: number, userId: number): Promise<void> {
  return apiRequest<void>(`/teams/${teamId}/members/${userId}`, {
    method: "DELETE",
  });
}

// ─── Email Invitations ─────────────────────────────────────────────────────

export async function inviteMemberByEmail(
  teamId: number,
  data: TeamMemberInviteByEmail,
): Promise<TeamMemberInvitationOut> {
  return apiRequest<TeamMemberInvitationOut>(`/teams/${teamId}/invite`, {
    method: "POST",
    body: data,
  });
}

export async function listTeamInvitations(
  teamId: number,
): Promise<TeamMemberInvitationOut[]> {
  return apiRequest<TeamMemberInvitationOut[]>(`/teams/${teamId}/invitations`);
}

export async function cancelTeamInvitation(
  teamId: number,
  inviteId: number,
): Promise<void> {
  return apiRequest<void>(`/teams/${teamId}/invitations/${inviteId}`, {
    method: "DELETE",
  });
}

export async function acceptTeamMemberInvitation(
  token: string,
): Promise<{ message: string; team_id: number; team_name: string }> {
  return apiRequest(`/teams/member-invitations/${token}/accept`, {
    method: "POST",
  });
}

// ─── User Search ───────────────────────────────────────────────────────────

export async function searchUsersForTeam(
  teamId: number,
  q: string,
): Promise<UserSearchResult[]> {
  return apiRequest<UserSearchResult[]>(`/teams/${teamId}/users/search`, {
    params: { q },
  });
}

// ─── Team Projects ─────────────────────────────────────────────────────────

export async function assignProjectToTeam(
  teamId: number,
  projectId: number,
): Promise<void> {
  return apiRequest<void>(`/teams/${teamId}/projects`, {
    method: "POST",
    body: { project_id: projectId },
  });
}

// ─── Company Members (for adding to team) ─────────────────────────────────

export interface CompanyMemberOut {
  id: number;
  email: string;
  account_type: string;
  company_id?: number;
  professional_profile?: {
    first_name: string;
    last_name: string;
    profession: string;
  };
}

export async function getCompanyMembers(): Promise<CompanyMemberOut[]> {
  return apiRequest<CompanyMemberOut[]>("/companies/me/members");
}
