import { apiRequest } from "./client";

export interface DashboardAnalytics {
  active_projects_count: number;
  total_projects_count: number;
  total_budget: number;
  budget_used: number;
  total_tasks_count: number;
  task_status_distribution: Record<string, number>;
  active_teams_count: number;
  recent_activities: Array<{ id: number; action: string; created_at: string }>;
}

export async function getDashboardAnalytics(
  projectIds?: number[]
): Promise<DashboardAnalytics> {
  const params: Record<string, string> = {};
  if (projectIds?.length) {
    params.project_ids = projectIds.join(",");
  }
  return apiRequest<DashboardAnalytics>("/dashboard/", { params });
}
