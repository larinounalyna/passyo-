import { apiRequest } from "./client";

export interface TaskWithDetails {
  id: number;
  title: string;
  status: "todo" | "in_progress" | "review" | "done" | "blocked";
  priority: "low" | "medium" | "high" | "critical";
  project_id: number;
  assigned_to?: number;
  start_date?: string;
  end_date?: string;
  description?: string;
  created_by: number;
  created_at: string;
  updated_at: string;
}

export interface TaskCreate {
  title: string;
  description?: string;
  status?: string;
  priority?: string;
  assigned_to?: number;
  start_date?: string;
  end_date?: string;
}

export async function getProjectTasks(projectId: number): Promise<TaskWithDetails[]> {
  return apiRequest<TaskWithDetails[]>(`/projects/${projectId}/tasks`);
}

export async function createTask(projectId: number, data: TaskCreate): Promise<TaskWithDetails> {
  return apiRequest<TaskWithDetails>(`/projects/${projectId}/tasks`, {
    method: "POST",
    body: data,
  });
}

export async function updateTask(taskId: number, data: Partial<TaskCreate>): Promise<TaskWithDetails> {
  return apiRequest<TaskWithDetails>(`/tasks/${taskId}`, {
    method: "PUT",
    body: data,
  });
}

export async function updateTaskStatus(taskId: number, status: string): Promise<TaskWithDetails> {
  return apiRequest<TaskWithDetails>(`/tasks/${taskId}/status`, {
    method: "PATCH",
    body: { status },
  });
}

export async function deleteTask(taskId: number): Promise<void> {
  return apiRequest<void>(`/tasks/${taskId}`, {
    method: "DELETE",
  });
}

// Retained for backward compatibility with existing dashboard widgets
export async function getTasksByAssignee(uid: number): Promise<TaskWithDetails[]> {
  // Queries dashboard endpoints which calculates/lists scoped tasks
  const stats = await apiRequest<any>("/dashboard/");
  // Fetch from user projects tasks directly
  const projects = await apiRequest<any[]>("/projects/");
  const allTasks: TaskWithDetails[] = [];
  for (const p of projects) {
    try {
      const tasks = await getProjectTasks(p.id);
      allTasks.push(...tasks.filter(t => t.assigned_to === uid));
    } catch {
      // ignore project load errors
    }
  }
  return allTasks;
}
