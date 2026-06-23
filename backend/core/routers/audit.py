"""routers/audit.py — Audit log queries"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from core.database import get_db
from core.models.user import User
from core.models.audit import AuditLog
from core.schemas.audit import AuditLogOut
from core.utils.dependencies import get_current_user

router = APIRouter(prefix="/audit", tags=["Audit Log"])


@router.get("", response_model=List[AuditLogOut])
@router.get("/", response_model=List[AuditLogOut])
async def list_audit_logs(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Only company admin or superadmin can view audit logs
    if not current_user.is_superadmin and not current_user.company_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only administrative users can access audit logs",
        )

    if current_user.is_superadmin:
        result = await db.execute(
            select(AuditLog).order_by(AuditLog.created_at.desc()).limit(200)
        )
    else:
        # Retrieve logs for users belonging to the company
        result = await db.execute(
            select(AuditLog)
            .join(User, AuditLog.user_id == User.id)
            .where(User.company_id == current_user.company_id)
            .order_by(AuditLog.created_at.desc())
            .limit(200)
        )

    return result.scalars().all()