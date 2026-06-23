// lib/api/projects.ts — Projects API client

import { apiRequest } from "./client";

export interface ProjectCreate {
  name: string;
  description?: string;
  location?: string;
  budget?: number;
  start_date?: string;
  end_date?: string;
  team_usernames?: string[];
}

export interface ProjectUpdate {
  name?: string;
  description?: string;
  location?: string;
  budget?: number;
  start_date?: string;
  end_date?: string;
  status?: string;
}

export interface ProjectOut {
  id: number;
  name: string;
  description?: string;
  location?: string;
  budget?: number;
  budget_used?: number;
  start_date?: string;
  end_date?: string;
  status: string;
  progress?: number;
  estimated_cost?: number;
  estimated_duration_days?: number;
  company_id?: number;
  created_by: number;
  project_chef_id?: number;
  created_at?: string;
  updated_at?: string;
}

export type TeamAssignmentStatus =
  | "invited"
  | "already_pending"
  | "already_accepted"
  | "not_found";

export interface TeamAssignmentResult {
  username: string;
  status: TeamAssignmentStatus;
  invitation_id?: number;
  team_id?: number;
}

export interface ProjectCreateResponse {
  project_id: number;
  project_name: string;
  status: string;
  team_results: TeamAssignmentResult[];
  failed_usernames: string[];
}

export interface TeamBrief {
  id: number;
  name: string;
  username?: string;
  chef_id?: number;
}

export interface ProjectTeamInvitation {
  id: number;
  project_id: number;
  team_id: number;
  invited_by: number;
  status: "pending" | "accepted" | "declined" | "expired";
  created_at: string;
  team?: TeamBrief;
}

export async function createProject(
  data: ProjectCreate,
): Promise<ProjectCreateResponse> {
  return apiRequest<ProjectCreateResponse>("/projects/", {
    method: "POST",
    body: data,
  });
}

export async function getProjects(): Promise<ProjectOut[]> {
  return apiRequest<ProjectOut[]>("/projects/");
}

export async function getProject(projectId: number | string): Promise<ProjectOut> {
  return apiRequest<ProjectOut>(`/projects/${projectId}`);
}

export async function updateProject(
  projectId: number | string,
  data: ProjectUpdate,
): Promise<ProjectOut> {
  return apiRequest<ProjectOut>(`/projects/${projectId}`, {
    method: "PATCH",
    body: data,
  });
}

export async function deleteProject(projectId: number | string): Promise<void> {
  return apiRequest<void>(`/projects/${projectId}`, { method: "DELETE" });
}

export async function getProjectTeamInvitations(
  projectId: number | string,
): Promise<ProjectTeamInvitation[]> {
  return apiRequest<ProjectTeamInvitation[]>(
    `/projects/${projectId}/team-invitations`,
  );
}

export async function assignTeamsToProject(
  projectId: number | string,
  teamUsernames: string[],
): Promise<TeamAssignmentResult[]> {
  return apiRequest<TeamAssignmentResult[]>(
    `/projects/${projectId}/assign-teams`,
    {
      method: "POST",
      body: { team_usernames: teamUsernames },
    },
  );
}

export async function uploadProjectFile(
  projectId: number | string,
  file: File,
): Promise<{ id: number; filename: string; estimated_cost?: number; tasks_created?: number }> {
  const form = new FormData();
  form.append("file", file);
  return apiRequest(`/projects/${projectId}/files`, {
    method: "POST",
    body: form,
  });
}

export async function getProjectOverview(projectId: number | string) {
  return apiRequest(`/projects/${projectId}/overview`);
}