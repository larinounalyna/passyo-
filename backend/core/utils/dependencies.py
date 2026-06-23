"""utils/dependencies.py — FastAPI dependency functions (auth, pagination)"""
from typing import Optional, Annotated
from fastapi import Depends, HTTPException, status, Header
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from core.database import get_db
from core.models.user import User
from core.utils.security import decode_token

bearer_scheme = HTTPBearer(auto_error=False)


async def get_current_user(
    credentials: Annotated[Optional[HTTPAuthorizationCredentials], Depends(bearer_scheme)],
    db: AsyncSession = Depends(get_db),
) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    if not credentials:
        raise credentials_exception

    payload = decode_token(credentials.credentials)
    if not payload or payload.get("type") != "access":
        raise credentials_exception

    user_id: Optional[int] = payload.get("sub")
    if user_id is None:
        raise credentials_exception

    result = await db.execute(select(User).where(User.id == int(user_id)))
    user = result.scalar_one_or_none()

    if not user:
        raise credentials_exception
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is not active. Please verify your email.",
        )

    return user


async def get_current_verified_user(
    current_user: Annotated[User, Depends(get_current_user)],
) -> User:
    if not current_user.is_verified:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Email not verified",
        )
    return current_user


async def get_current_superadmin(
    current_user: Annotated[User, Depends(get_current_verified_user)],
) -> User:
    if not current_user.is_superadmin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Super admin access required",
        )
    return current_user


# ─── Pagination ────────────────────────────────────────────────────────────
class PaginationParams:
    def __init__(self, skip: int = 0, limit: int = 50):
        self.skip = max(0, skip)
        self.limit = min(200, max(1, limit))


# ─── RBAC permission dependency factory ────────────────────────────────────
def require_permission(permission_slug: str):
    """
    Returns a FastAPI dependency that checks whether the current user holds
    `permission_slug`, either globally or scoped to the `{id}` path param
    (treated as a project id) when present on the route.

    This is ADDITIVE to existing ownership checks (creator / company member /
    project member) performed elsewhere in a router — it is not a
    replacement. A user with zero role assignments is NOT blocked by this
    dependency; it only blocks users who hold a role that explicitly lacks
    the permission. Callers compose it with ownership like:

        await get_project_or_raise(id, current_user, db)   # ownership
        if not (is_creator or has_permission):              # role-based
            raise 403

    See rbac_service.check_user_permission for the underlying logic.
    """
    from core.services.rbac_service import check_user_permission

    async def _checker(
        id: Optional[int] = None,
        current_user: User = Depends(get_current_user),
        db: AsyncSession = Depends(get_db),
    ) -> User:
        if current_user.is_superadmin:
            return current_user
        has_perm = await check_user_permission(
            db=db,
            user_id=current_user.id,
            permission_slug=permission_slug,
            project_id=id,
        )
        if not has_perm:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Missing required permission: {permission_slug}",
            )
        return current_user

    return _checker
