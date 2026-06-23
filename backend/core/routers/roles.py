"""routers/roles.py — RBAC API router"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from core.database import get_db
from core.models.user import User
from core.models.role import Role, Permission
from core.schemas.role import RoleOut, PermissionOut, RoleAssignRequest
from core.utils.dependencies import get_current_user
from core.services.rbac_service import assign_role_to_user

router = APIRouter(prefix="/roles", tags=["Roles & Permissions"])


@router.get("", response_model=List[RoleOut])
@router.get("/", response_model=List[RoleOut])
async def list_roles(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Role))
    return result.scalars().all()


@router.get("/permissions", response_model=List[PermissionOut])
async def list_permissions(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Permission))
    return result.scalars().all()


@router.post("/assign", status_code=status.HTTP_200_OK)
async def assign_user_role(
    payload: RoleAssignRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Only company admin or superadmin can assign roles
    if not current_user.is_superadmin and not current_user.company_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only company administrators or super admins can assign roles",
        )

    # Target user must be in the same company as the assigner (unless
    # superadmin). Previously this was unchecked, so any company account
    # could assign a role to literally any user id, including users that
    # belonged to a different company entirely.
    if not current_user.is_superadmin:
        target_res = await db.execute(select(User).where(User.id == payload.user_id))
        target_user = target_res.scalar_one_or_none()
        if not target_user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Target user not found",
            )
        if target_user.company_id != current_user.company_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only assign roles to members of your own company",
            )

    # If assigning to project, verify project access first
    if payload.project_id:
        from core.routers.projects import get_project_or_raise
        await get_project_or_raise(payload.project_id, current_user, db)

    try:
        await assign_role_to_user(
            db=db,
            user_id=payload.user_id,
            role_slug=payload.role_slug,
            project_id=payload.project_id,
            assigned_by=current_user.id
        )
        await db.commit()
        return {"message": f"Role '{payload.role_slug}' assigned successfully."}
    except ValueError as e:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )