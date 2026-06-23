"""routers/dashboard.py — Unified dashboard analytics"""
from typing import List

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import or_, and_

from core.database import get_db
from core.models.user import User
from core.models.project import Project, ProjectStatus, ProjectMember
from core.models.team import Team, TeamMember, TeamProject
from core.models.task import Task, TaskStatus
from core.models.audit import AuditLog
from core.schemas.dashboard import DashboardAnalyticsOut, CalendarTaskOut
from core.utils.dependencies import get_current_user
from core.utils.project_helpers import serialize_task

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("", response_model=DashboardAnalyticsOut)
@router.get("/", response_model=DashboardAnalyticsOut)
async def get_dashboard_analytics(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Determine Scope (Company vs Individual Professional)
    if current_user.company_id:
        # Company admin: see all company projects and teams
        proj_res = await db.execute(
            select(Project).where(Project.company_id == current_user.company_id)
        )
        projects = proj_res.scalars().all()

        # Teams
        teams_res = await db.execute(
            select(Team).where(Team.company_id == current_user.company_id)
        )
        teams = teams_res.scalars().all()

        # Recent activities (audit log)
        audit_res = await db.execute(
            select(AuditLog)
            .join(User, AuditLog.user_id == User.id)
            .where(User.company_id == current_user.company_id)
            .order_by(AuditLog.created_at.desc())
            .limit(10)
        )
        activities = audit_res.scalars().all()
    else:
        # Professional user: see projects they're directly assigned to + team projects
        # 1. Projects created or shared with professional
        proj_res = await db.execute(
            select(Project)
            .outerjoin(ProjectMember, ProjectMember.project_id == Project.id)
            .where(
                or_(
                    Project.created_by == current_user.id,
                    ProjectMember.user_id == current_user.id
                )
            )
            .distinct()
        )
        direct_projects = proj_res.scalars().all()
        
        # 2. Projects assigned to teams the user is a member of
        team_proj_res = await db.execute(
            select(Project)
            .join(TeamProject, TeamProject.project_id == Project.id)
            .join(TeamMember, TeamMember.team_id == TeamProject.team_id)
            .where(TeamMember.user_id == current_user.id)
            .distinct()
        )
        team_projects = team_proj_res.scalars().all()
        
        # Combine and deduplicate
        all_project_ids = set(p.id for p in direct_projects + team_projects)
        projects = direct_projects + [p for p in team_projects if p.id not in set(p.id for p in direct_projects)]
        
        # Get teams user is a member of
        teams_res = await db.execute(
            select(Team)
            .join(TeamMember, TeamMember.team_id == Team.id)
            .where(TeamMember.user_id == current_user.id)
        )
        teams = teams_res.scalars().all()

        # Recent activities
        audit_res = await db.execute(
            select(AuditLog)
            .where(AuditLog.user_id == current_user.id)
            .order_by(AuditLog.created_at.desc())
            .limit(10)
        )
        activities = audit_res.scalars().all()

    # Calculations
    total_projects = len(projects)
    active_projects = sum(
        1 for p in projects
        if p.status in [
            ProjectStatus.active,
            ProjectStatus.on_track,
            ProjectStatus.risk,
            ProjectStatus.blocked
        ]
    )

    total_budget = sum(p.budget or 0.0 for p in projects)
    budget_used = sum(p.budget_used or 0.0 for p in projects)
    active_teams_count = len(teams)

    # Tasks calculation
    task_dist = {"todo": 0, "in_progress": 0, "review": 0, "done": 0, "blocked": 0}
    total_tasks = 0

    if projects:
        project_ids = [p.id for p in projects]
        if current_user.company_id:
            task_res = await db.execute(
                select(Task).where(Task.project_id.in_(project_ids))
            )
        else:
            task_res = await db.execute(
                select(Task).where(
                    and_(
                        Task.project_id.in_(project_ids),
                        or_(
                            Task.assigned_to == current_user.id,
                            Task.created_by == current_user.id
                        )
                    )
                )
            )
        tasks = task_res.scalars().all()
        total_tasks = len(tasks)
        for t in tasks:
            status_str = t.status.value if hasattr(t.status, "value") else str(t.status)
            if status_str in task_dist:
                task_dist[status_str] += 1
            elif status_str == "todo":
                task_dist["todo"] += 1
            elif status_str == "done":
                task_dist["done"] += 1
            elif status_str == "blocked":
                task_dist["blocked"] += 1
            elif status_str == "review":
                task_dist["review"] += 1
            else:
                task_dist["in_progress"] += 1

    return {
        "active_projects_count": active_projects,
        "total_projects_count": total_projects,
        "total_budget": total_budget,
        "budget_used": budget_used,
        "total_tasks_count": total_tasks,
        "task_status_distribution": task_dist,
        "active_teams_count": active_teams_count,
        "recent_activities": activities,
    }


@router.get("/calendar", response_model=List[CalendarTaskOut])
async def get_user_calendar_tasks(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """All tasks across projects the user participates in."""
    if current_user.company_id:
        proj_res = await db.execute(
            select(Project).where(Project.company_id == current_user.company_id)
        )
    else:
        proj_res = await db.execute(
            select(Project)
            .outerjoin(ProjectMember, ProjectMember.project_id == Project.id)
            .where(
                or_(
                    Project.created_by == current_user.id,
                    ProjectMember.user_id == current_user.id,
                )
            )
            .distinct()
        )
    direct_ids = [p.id for p in proj_res.scalars().all()]

    team_proj_res = await db.execute(
        select(TeamProject.project_id)
        .join(TeamMember, TeamMember.team_id == TeamProject.team_id)
        .where(TeamMember.user_id == current_user.id)
    )
    all_ids = list(set(direct_ids + team_proj_res.scalars().all()))
    if not all_ids:
        return []

    if current_user.company_id:
        task_res = await db.execute(
            select(Task, Project.name)
            .join(Project, Project.id == Task.project_id)
            .where(Task.project_id.in_(all_ids))
        )
    else:
        task_res = await db.execute(
            select(Task, Project.name)
            .join(Project, Project.id == Task.project_id)
            .where(
                Task.project_id.in_(all_ids),
                or_(
                    Task.assigned_to == current_user.id,
                    Task.created_by == current_user.id,
                ),
            )
        )

    items = []
    for task, project_name in task_res.all():
        serialized = serialize_task(task)
        serialized["project_name"] = project_name
        items.append(CalendarTaskOut(**serialized))
    return items