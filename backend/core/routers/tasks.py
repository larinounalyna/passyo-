"""routers/tasks.py — Task operations with project-scoped endpoints."""
from datetime import date
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from core.database import get_db
from core.models.task import Task, TaskCategory, TaskPriority, TaskStatus
from core.models.user import User
from core.schemas.task import TaskOut, TaskStatusUpdate, TaskUpdate
from core.services.project_service import recalculate_project_progress
from core.utils.dependencies import get_current_user
from core.utils.project_helpers import (
    can_manage_task,
    id_to_status,
    require_project_access,
    serialize_task,
    status_to_id,
)

router = APIRouter(prefix="/tasks", tags=["Tasks"])


class TaskCreatePayload(BaseModel):
    project_id: int
    title: str
    description: Optional[str] = None
    category: Optional[str] = None
    team_id: Optional[int] = None
    assigned_to: Optional[int] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status_id: Optional[int] = 1
    priority: Optional[str] = "medium"


class TaskPatchPayload(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    team_id: Optional[int] = None
    assigned_to: Optional[int] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status_id: Optional[int] = None
    status: Optional[TaskStatus] = None
    priority: Optional[str] = None


CATEGORY_MAP = {
    "general": TaskCategory.other,
    "gros oeuvre": TaskCategory.gros_oeuvre,
    "gros_oeuvre": TaskCategory.gros_oeuvre,
    "second oeuvre": TaskCategory.second_oeuvre,
    "second_oeuvre": TaskCategory.second_oeuvre,
    "finitions": TaskCategory.finitions,
    "vrd": TaskCategory.vrd,
    "equipements": TaskCategory.equipements,
}


def _parse_category(raw: Optional[str]) -> Optional[TaskCategory]:
    if not raw:
        return TaskCategory.other
    return CATEGORY_MAP.get(raw.lower().strip(), TaskCategory.other)


async def get_task_or_raise(task_id: int, user: User, db: AsyncSession) -> Task:
    result = await db.execute(select(Task).where(Task.id == task_id))
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
    await require_project_access(task.project_id, user, db)
    return task


@router.get("/project/{project_id}")
async def list_project_tasks(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await require_project_access(project_id, current_user, db)
    result = await db.execute(select(Task).where(Task.project_id == project_id))
    tasks = result.scalars().all()
    return [serialize_task(t) for t in tasks]


@router.post("", status_code=status.HTTP_201_CREATED)
@router.post("/", status_code=status.HTTP_201_CREATED)
async def create_task(
    payload: TaskCreatePayload,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await require_project_access(payload.project_id, current_user, db)

    task = Task(
        project_id=payload.project_id,
        title=payload.title,
        description=payload.description,
        category=_parse_category(payload.category),
        team_id=payload.team_id,
        assigned_to=payload.assigned_to,
        start_date=payload.start_date,
        end_date=payload.end_date,
        status=id_to_status(payload.status_id or 1),
        priority=TaskPriority(payload.priority) if payload.priority in TaskPriority.__members__ else TaskPriority.medium,
        created_by=current_user.id,
    )
    db.add(task)
    await db.flush()

    from core.models.project import Project
    from core.services.report_service import append_task_change_to_daily_report

    proj_res = await db.execute(select(Project).where(Project.id == payload.project_id))
    project = proj_res.scalar_one()
    await recalculate_project_progress(project, db)
    await append_task_change_to_daily_report(db, project, task, "created", current_user.id)

    await db.commit()
    await db.refresh(task)
    return serialize_task(task)


@router.get("/{id}", response_model=TaskOut)
async def get_task(
    id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    task = await get_task_or_raise(id, current_user, db)
    return task


@router.put("/{id}", response_model=TaskOut)
async def update_task(
    id: int,
    payload: TaskUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    task = await get_task_or_raise(id, current_user, db)
    if not await can_manage_task(task, current_user, db):
        raise HTTPException(status_code=403, detail="You cannot update this task")

    for field, val in payload.dict(exclude_unset=True).items():
        setattr(task, field, val)

    from core.models.project import Project
    from core.services.report_service import append_task_change_to_daily_report

    proj_res = await db.execute(select(Project).where(Project.id == task.project_id))
    project = proj_res.scalar_one()
    await recalculate_project_progress(project, db)
    await append_task_change_to_daily_report(db, project, task, "updated", current_user.id)

    await db.commit()
    await db.refresh(task)
    return task


@router.patch("/{id}")
async def patch_task(
    id: int,
    payload: TaskPatchPayload,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    task = await get_task_or_raise(id, current_user, db)
    if not await can_manage_task(task, current_user, db):
        raise HTTPException(status_code=403, detail="You cannot update this task")

    data = payload.dict(exclude_unset=True)
    if "status_id" in data:
        task.status = id_to_status(data.pop("status_id"))
    if "category" in data:
        task.category = _parse_category(data.pop("category"))
    if "priority" in data and data["priority"]:
        try:
            task.priority = TaskPriority(data.pop("priority"))
        except ValueError:
            data.pop("priority", None)

    for field, val in data.items():
        if val is not None and hasattr(task, field):
            setattr(task, field, val)

    from core.models.project import Project
    from core.services.report_service import append_task_change_to_daily_report

    proj_res = await db.execute(select(Project).where(Project.id == task.project_id))
    project = proj_res.scalar_one()
    await recalculate_project_progress(project, db)
    await append_task_change_to_daily_report(db, project, task, "status_changed", current_user.id)

    await db.commit()
    await db.refresh(task)
    return serialize_task(task)


@router.patch("/{id}/status", response_model=TaskOut)
async def update_task_status(
    id: int,
    payload: TaskStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    task = await get_task_or_raise(id, current_user, db)
    if not await can_manage_task(task, current_user, db):
        raise HTTPException(status_code=403, detail="You cannot update this task")

    task.status = payload.status

    from core.models.project import Project
    from core.services.report_service import append_task_change_to_daily_report

    proj_res = await db.execute(select(Project).where(Project.id == task.project_id))
    project = proj_res.scalar_one()
    await recalculate_project_progress(project, db)
    await append_task_change_to_daily_report(db, project, task, "status_changed", current_user.id)

    await db.commit()
    await db.refresh(task)
    return task


@router.delete("/{id}")
async def delete_task(
    id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    task = await get_task_or_raise(id, current_user, db)
    if not await can_manage_task(task, current_user, db):
        raise HTTPException(status_code=403, detail="You cannot delete this task")

    project_id = task.project_id
    await db.delete(task)

    from core.models.project import Project

    proj_res = await db.execute(select(Project).where(Project.id == project_id))
    project = proj_res.scalar_one_or_none()
    if project:
        await recalculate_project_progress(project, db)

    await db.commit()
    return {"message": "Task deleted successfully"}