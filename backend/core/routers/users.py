"""routers/users.py — User management and directory queries"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from core.database import get_db
from core.models.user import User, AccountType
from core.models.project import Project, ProjectMember
from core.models.company import Company, Professional
from core.schemas.auth import UserOut, ProfileUpdate
from core.utils.dependencies import get_current_user

router = APIRouter(prefix="/users", tags=["Users"])


@router.patch("/me", response_model=UserOut)
async def update_my_profile(
    payload: ProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if payload.avatar_url is not None:
        current_user.avatar_url = payload.avatar_url

    if current_user.account_type == AccountType.professional:
        prof_res = await db.execute(
            select(Professional).where(Professional.user_id == current_user.id)
        )
        prof = prof_res.scalar_one_or_none()
        if prof:
            if payload.first_name is not None:
                prof.first_name = payload.first_name
            if payload.last_name is not None:
                prof.last_name = payload.last_name
            if payload.profession is not None:
                prof.profession = payload.profession
            if payload.phone is not None:
                prof.phone = payload.phone
            if payload.bio is not None:
                prof.bio = payload.bio
            if payload.location is not None:
                prof.location = payload.location

    elif current_user.account_type == AccountType.company and current_user.company_id:
        comp_res = await db.execute(select(Company).where(Company.id == current_user.company_id))
        company = comp_res.scalar_one_or_none()
        if company:
            if payload.company_name is not None:
                company.name = payload.company_name
            if payload.company_phone is not None:
                company.phone = payload.company_phone
            if payload.industry is not None:
                company.industry = payload.industry

    await db.commit()
    result = await db.execute(
        select(User)
        .where(User.id == current_user.id)
        .options(selectinload(User.company), selectinload(User.professional_profile))
    )
    return result.scalar_one()


@router.get("", response_model=List[UserOut])
@router.get("/", response_model=List[UserOut])
async def list_company_members(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not current_user.company_id:
        return [current_user]

    result = await db.execute(
        select(User)
        .where(User.company_id == current_user.company_id)
        .options(selectinload(User.company), selectinload(User.professional_profile))
    )
    return result.scalars().all()


@router.get("/professionals", response_model=List[UserOut])
async def list_professionals_directory(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(User)
        .where(User.account_type == AccountType.professional)
        .options(selectinload(User.professional_profile))
    )
    return result.scalars().all()


@router.get("/{id}", response_model=UserOut)
async def get_user_profile(
    id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(User)
        .where(User.id == id)
        .options(selectinload(User.company), selectinload(User.professional_profile))
    )
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    # ─── Access scoping ─────────────────────────────────────────────────────
    # A user may view: themself, a colleague in the same company, or a
    # professional they currently share at least one project with.
    if user.id == current_user.id:
        return user

    if current_user.company_id and user.company_id == current_user.company_id:
        return user

    shared_project = await db.execute(
        select(ProjectMember.id)
        .where(ProjectMember.user_id == id)
        .where(
            ProjectMember.project_id.in_(
                select(ProjectMember.project_id).where(ProjectMember.user_id == current_user.id)
            )
        )
        .limit(1)
    )
    if shared_project.scalar_one_or_none():
        return user

    # Professional directory listings are intentionally public to authenticated
    # users (used when companies search for professionals to invite), so allow
    # read access to a professional's basic profile in that case only.
    if user.account_type == AccountType.professional:
        return user

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="You do not have access to this user's profile",
    )