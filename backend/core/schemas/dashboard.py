"""schemas/dashboard.py — Dashboard analytics response schemas"""
from typing import Dict, List, Any, Optional
from pydantic import BaseModel

from core.schemas.audit import AuditLogOut


class DashboardAnalyticsOut(BaseModel):
    active_projects_count: int
    total_projects_count: int
    total_budget: float
    budget_used: float
    total_tasks_count: int
    task_status_distribution: Dict[str, int]
    active_teams_count: int
    recent_activities: List[AuditLogOut]


class CalendarTaskOut(BaseModel):
    id: int
    project_id: int
    project_name: Optional[str] = None
    title: str
    description: Optional[str] = None
    status: str
    status_id: int
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    assigned_to: Optional[int] = None