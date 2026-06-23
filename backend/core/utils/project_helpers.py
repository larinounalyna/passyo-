"""Shared project access, progress, flags, and serialization helpers."""
from __future__ import annotations

import json
import secrets
from datetime import date, datetime, timedelta
from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from core.models.project import Project, ProjectMember, ProjectStatus
from core.models.team import Team, TeamMember, TeamProject
from core.models.task import Task, TaskStatus
from core.models.flag import DeadlineFlag, FlagSeverity
from core.models.user import User
from core.schemas.project import ProjectOut


STATUS_ID_MAP = {
    TaskStatus.todo: 1,
    TaskStatus.in_progress: 2,
    TaskStatus.review: 3,
    TaskStatus.done: 4,
    TaskStatus.blocked: 2,
}

ID_TO_STATUS = {
    1: TaskStatus.todo,
    2: TaskStatus.in_progress,
    3: TaskStatus.review,
    4: TaskStatus.done,
}


def status_to_id(task_status: TaskStatus) -> int:
    return STATUS_ID_MAP.get(task_status, 1)


def id_to_status(status_id: int) -> TaskStatus:
    return ID_TO_STATUS.get(status_id, TaskStatus.todo)


def serialize_project(project: Project) -> ProjectOut:
    return ProjectOut(
        id=project.id,
        name=project.name,
        description=project.description,
        location=project.location,
        budget=project.budget,
        budget_used=project.budget_used,
        start_date=project.start_date,
        end_date=project.end_date,
        status=project.status.value if hasattr(project.status, "value") else str(project.status),
        progress=project.progress,
        estimated_cost=project.estimated_cost,
        estimated_duration_days=project.estimated_duration_days,
        company_id=project.company_id,
        created_by=project.created_by,
        project_chef_id=project.project_chef_id,
        created_at=project.created_at,
        updated_at=project.updated_at,
    )


def serialize_task(task: Task) -> dict:
    return {
        "id": task.id,
        "project_id": task.project_id,
        "title": task.title,
        "description": task.description,
        "category": task.category.value if task.category else None,
        "team_id": task.team_id,
        "status": task.status.value if hasattr(task.status, "value") else str(task.status),
        "status_id": status_to_id(task.status),
        "priority": task.priority.value if hasattr(task.priority, "value") else str(task.priority),
        "assigned_to": task.assigned_to,
        "start_date": task.start_date.isoformat() if task.start_date else None,
        "end_date": task.end_date.isoformat() if task.end_date else None,
        "created_by": task.created_by,
        "created_at": task.created_at.isoformat() if task.created_at else None,
        "updated_at": task.updated_at.isoformat() if task.updated_at else None,
    }


async def get_project_or_raise(project_id: int, db: AsyncSession) -> Project:
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
    return project


async def user_has_project_access(project_id: int, user: User, db: AsyncSession) -> bool:
    project = await get_project_or_raise(project_id, db)

    if project.created_by == user.id:
        return True

    if project.company_id and user.company_id == project.company_id:
        return True

    mem = await db.execute(
        select(ProjectMember).where(
            ProjectMember.project_id == project_id,
            ProjectMember.user_id == user.id,
        )
    )
    if mem.scalar_one_or_none():
        return True

    team_access = await db.execute(
        select(TeamProject)
        .join(TeamMember, TeamMember.team_id == TeamProject.team_id)
        .where(TeamProject.project_id == project_id, TeamMember.user_id == user.id)
    )
    return team_access.scalar_one_or_none() is not None


async def require_project_access(project_id: int, user: User, db: AsyncSession) -> Project:
    project = await get_project_or_raise(project_id, db)
    if not await user_has_project_access(project_id, user, db):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You do not have access to this project")
    return project


async def is_project_chef(project: Project, user: User, db: AsyncSession) -> bool:
    if project.project_chef_id == user.id or project.created_by == user.id:
        return True
    mem = await db.execute(
        select(ProjectMember).where(
            ProjectMember.project_id == project.id,
            ProjectMember.user_id == user.id,
            ProjectMember.role == "project_chef",
        )
    )
    return mem.scalar_one_or_none() is not None


async def require_project_chef(project_id: int, user: User, db: AsyncSession) -> Project:
    project = await require_project_access(project_id, user, db)
    if not await is_project_chef(project, user, db):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the project chef can perform this action")
    return project


async def can_manage_task(task: Task, user: User, db: AsyncSession) -> bool:
    if await is_project_chef(await get_project_or_raise(task.project_id, db), user, db):
        return True

    if task.assigned_to == user.id or task.created_by == user.id:
        return True

    if task.team_id:
        admin_check = await db.execute(
            select(TeamMember).where(
                TeamMember.team_id == task.team_id,
                TeamMember.user_id == user.id,
                TeamMember.is_admin == True,  # noqa: E712
            )
        )
        if admin_check.scalar_one_or_none():
            return True

        team_res = await db.execute(select(Team).where(Team.id == task.team_id))
        team = team_res.scalar_one_or_none()
        if team and team.lead_id == user.id:
            return True

    return False


async def recalculate_project_progress(project: Project, db: AsyncSession) -> float:
    result = await db.execute(select(Task).where(Task.project_id == project.id))
    tasks = result.scalars().all()

    if not tasks:
        project.progress = 0.0
    else:
        done = sum(1 for t in tasks if t.status == TaskStatus.done)
        project.progress = round((done / len(tasks)) * 100, 1)

    if tasks:
        if all(t.status == TaskStatus.done for t in tasks):
            project.status = ProjectStatus.completed
        elif any(t.status == TaskStatus.blocked for t in tasks):
            project.status = ProjectStatus.blocked
        elif project.end_date:
            days_left = (project.end_date - date.today()).days
            expected = max(0, 100 - (days_left / max(1, (project.end_date - (project.start_date or project.end_date)).days or 1)) * 100)
            if days_left <= 7 and project.progress < expected - 15:
                project.status = ProjectStatus.risk
            elif project.progress >= expected - 5:
                project.status = ProjectStatus.on_track
            else:
                project.status = ProjectStatus.active
        else:
            project.status = ProjectStatus.active

    await update_deadline_flags(project, db)
    project.updated_at = datetime.utcnow()
    return project.progress


async def update_deadline_flags(project: Project, db: AsyncSession) -> None:
    if not project.end_date:
        return

    days_left = (project.end_date - date.today()).days
    if days_left > 30:
        return

    existing = await db.execute(
        select(DeadlineFlag).where(
            DeadlineFlag.project_id == project.id,
            DeadlineFlag.is_dismissed == False,  # noqa: E712
        )
    )
    active_flags = existing.scalars().all()
    if active_flags and days_left > 14:
        return

    severity = None
    message = None
    if days_left <= 0 and project.progress < 100:
        severity = FlagSeverity.critical
        message = f"Project deadline passed with {project.progress:.0f}% progress"
    elif days_left <= 7 and project.progress < 50:
        severity = FlagSeverity.critical
        message = f"Only {days_left} days left but progress is {project.progress:.0f}%"
    elif days_left <= 14 and project.progress < 40:
        severity = FlagSeverity.warning
        message = f"Approaching deadline ({days_left} days) with slow progress ({project.progress:.0f}%)"

    if severity and message:
        if not any(f.message == message for f in active_flags):
            db.add(
                DeadlineFlag(
                    project_id=project.id,
                    severity=severity,
                    message=message,
                    days_remaining=days_left,
                    progress_at_flag=project.progress,
                )
            )


async def assign_teams_to_project(
    db: AsyncSession,
    project: Project,
    team_usernames: list[str],
    current_user: User,
) -> tuple[list, list[str]]:
    from core.models.project_team_invitation import (
        ProjectTeamInvitation,
        ProjectTeamInvitationStatus,
    )
    from core.models.notification import NotificationType
    from core.services.notification_service import trigger_in_app_notification

    invited, failed, seen = [], [], set()

    for raw in team_usernames:
        username = str(raw).strip().lower().lstrip("@")
        if not username or username in seen:
            continue
        seen.add(username)

        query = select(Team).where(func.lower(Team.username) == username)
        if current_user.company_id:
            query = query.where(Team.company_id == current_user.company_id)
        team_result = await db.execute(query)
        team = team_result.scalar_one_or_none()
        if not team:
            failed.append(username)
            continue

        existing_res = await db.execute(
            select(ProjectTeamInvitation).where(
                ProjectTeamInvitation.project_id == project.id,
                ProjectTeamInvitation.team_id == team.id,
            )
        )
        existing = existing_res.scalar_one_or_none()
        if existing:
            if existing.status == ProjectTeamInvitationStatus.declined:
                existing.status = ProjectTeamInvitationStatus.pending
                existing.expires_at = datetime.utcnow() + timedelta(days=14)
            invited.append(existing)
            continue

        token = secrets.token_urlsafe(32)
        inv = ProjectTeamInvitation(
            project_id=project.id,
            team_id=team.id,
            invited_by=current_user.id,
            team_chef_id=team.lead_id,
            token=token,
            status=ProjectTeamInvitationStatus.pending,
            expires_at=datetime.utcnow() + timedelta(days=14),
        )
        db.add(inv)
        invited.append(inv)

        chef_id = team.lead_id
        if chef_id:
            try:
                await trigger_in_app_notification(
                    db=db,
                    user_id=chef_id,
                    notification_type=NotificationType.team_invitation,
                    title="Project team invitation",
                    message=f"Your team '{team.name}' has been invited to join project '{project.name}'.",
                    metadata={"project_id": project.id, "team_id": team.id, "token": token},
                )
            except Exception:
                pass

    return invited, failed