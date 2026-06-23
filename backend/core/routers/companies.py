"""routers/companies.py — Company administration and stats"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from core.database import get_db
from core.models.user import User
from core.models.company import Company
from core.models.project import Project, ProjectStatus
from core.models.task import Task, TaskStatus
from core.schemas.auth import CompanyOut, UserOut
from core.schemas.company import CompanyUpdate, CompanyStatsOut
from core.utils.dependencies import get_current_user
from core.services.rbac_service import check_user_permission

router = APIRouter(prefix="/companies", tags=["Companies"])


@router.get("/me", response_model=CompanyOut)
async def get_my_company(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not current_user.company_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User is not associated with a company",
        )
    result = await db.execute(select(Company).where(Company.id == current_user.company_id))
    company = result.scalar_one_or_none()
    if not company:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company not found",
        )
    return company


@router.put("/me", response_model=CompanyOut)
async def update_my_company(
    payload: CompanyUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not current_user.company_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User is not associated with a company",
        )

    # RBAC: only users holding manage_company_settings (e.g. company_admin)
    # may edit company settings. This was previously unguarded — any
    # authenticated member of the company could change billing/profile
    # settings for the whole company.
    if not current_user.is_superadmin:
        has_perm = await check_user_permission(
            db=db,
            user_id=current_user.id,
            permission_slug="manage_company_settings",
        )
        if not has_perm:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Missing required permission: manage_company_settings",
            )

    result = await db.execute(select(Company).where(Company.id == current_user.company_id))
    company = result.scalar_one_or_none()
    if not company:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company not found",
        )

    for field, val in payload.dict(exclude_unset=True).items():
        setattr(company, field, val)

    await db.commit()
    await db.refresh(company)
    return company


@router.get("/me/members", response_model=List[UserOut])
async def list_company_members(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not current_user.company_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User is not associated with a company",
        )
    result = await db.execute(
        select(User)
        .where(User.company_id == current_user.company_id)
        .options(selectinload(User.company), selectinload(User.professional_profile))
    )
    return result.scalars().all()


@router.get("/me/stats", response_model=CompanyStatsOut)
async def get_company_stats(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not current_user.company_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User is not associated with a company",
        )

    # 1. Projects stats
    proj_res = await db.execute(
        select(Project).where(Project.company_id == current_user.company_id)
    )
    projects = proj_res.scalars().all()
    projects_count = len(projects)

    active_projects_count = sum(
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

    # 2. Members count
    mem_res = await db.execute(
        select(User).where(User.company_id == current_user.company_id)
    )
    members_count = len(mem_res.scalars().all())

    # 3. Tasks count
    tasks_todo = 0
    tasks_in_progress = 0
    tasks_done = 0

    if projects:
        project_ids = [p.id for p in projects]
        task_res = await db.execute(
            select(Task).where(Task.project_id.in_(project_ids))
        )
        tasks = task_res.scalars().all()
        for t in tasks:
            if t.status == TaskStatus.todo:
                tasks_todo += 1
            elif t.status in [TaskStatus.in_progress, TaskStatus.review]:
                tasks_in_progress += 1
            elif t.status == TaskStatus.done:
                tasks_done += 1

    return {
        "projects_count": projects_count,
        "active_projects_count": active_projects_count,
        "total_budget": total_budget,
        "budget_used": budget_used,
        "members_count": members_count,
        "tasks_todo": tasks_todo,
        "tasks_in_progress": tasks_in_progress,
        "tasks_done": tasks_done,
    }
