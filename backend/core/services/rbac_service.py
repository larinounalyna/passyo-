"""services/rbac_service.py — Role-based access control service"""
import logging
from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from core.models.role import Role, Permission, RolePermission, UserRole
from core.models.user import User

logger = logging.getLogger(__name__)

# Define system permissions
SYSTEM_PERMISSIONS = [
    # Projects
    ("create_project", "Create projects"),
    ("edit_project", "Edit projects details"),
    ("delete_project", "Delete projects"),
    ("view_project", "View project details"),
    # Teams
    ("manage_team", "Create, update, delete teams and manage members"),
    ("view_team", "View team configuration and members"),
    # Tasks
    ("create_task", "Create tasks within projects"),
    ("edit_task", "Edit or re-assign tasks"),
    ("delete_task", "Delete tasks"),
    ("view_task", "View tasks"),
    # Financials / Suivi Docs
    ("generate_invoices", "Generate and approve billing situations"),
    ("access_financial", "View project budget and financial reports"),
    ("manage_company_settings", "Manage company profile and billing settings"),
    ("approve_reports", "Approve daily, weekly or inspection reports"),
]

# Define system roles and their permission slugs
SYSTEM_ROLES = {
    "superadmin": [p[0] for p in SYSTEM_PERMISSIONS],  # Everything
    "company_admin": [
        "create_project", "edit_project", "delete_project", "view_project",
        "manage_team", "view_team",
        "create_task", "edit_task", "delete_task", "view_task",
        "generate_invoices", "access_financial", "manage_company_settings", "approve_reports"
    ],
    "team_lead": [
        "create_project", "edit_project", "view_project",
        "manage_team", "view_team",
        "create_task", "edit_task", "view_task",
        "generate_invoices", "access_financial", "approve_reports"
    ],
    "project_manager": [
        "edit_project", "view_project",
        "view_team",
        "create_task", "edit_task", "delete_task", "view_task",
        "generate_invoices", "access_financial", "approve_reports"
    ],
    "site_manager": [
        "view_project", "view_team",
        "create_task", "edit_task", "view_task",
        "approve_reports"
    ],
    "safety_officer": [
        "view_project", "view_task"
    ],
    "professional": [
        "view_project", "view_task", "create_task", "edit_task"
    ]
}


async def seed_roles_and_permissions(db: AsyncSession):
    """Seed permissions, roles and role-permission mappings into the database."""
    try:
        # 1. Seed Permissions
        perm_map = {}
        for slug, name in SYSTEM_PERMISSIONS:
            result = await db.execute(select(Permission).where(Permission.slug == slug))
            perm = result.scalar_one_or_none()
            if not perm:
                perm = Permission(name=name, slug=slug)
                db.add(perm)
                await db.flush()
            perm_map[slug] = perm

        # 2. Seed Roles
        for role_slug, perm_slugs in SYSTEM_ROLES.items():
            result = await db.execute(select(Role).where(Role.slug == role_slug))
            role = result.scalar_one_or_none()
            if not role:
                role = Role(name=role_slug.replace("_", " ").title(), slug=role_slug)
                db.add(role)
                await db.flush()

            # Assign permissions to role
            for p_slug in perm_slugs:
                perm = perm_map.get(p_slug)
                if perm:
                    # Check if mapping exists
                    map_res = await db.execute(
                        select(RolePermission).where(
                            RolePermission.role_id == role.id,
                            RolePermission.permission_id == perm.id
                        )
                    )
                    if not map_res.scalar_one_or_none():
                        rp = RolePermission(role_id=role.id, permission_id=perm.id)
                        db.add(rp)

        await db.commit()
        logger.info("Roles and permissions seeded successfully.")
    except Exception as e:
        await db.rollback()
        logger.error(f"Error seeding roles and permissions: {e}")


async def assign_role_to_user(
    db: AsyncSession,
    user_id: int,
    role_slug: str,
    project_id: Optional[int] = None,
    assigned_by: Optional[int] = None
) -> UserRole:
    # Get role
    role_res = await db.execute(select(Role).where(Role.slug == role_slug))
    role = role_res.scalar_one_or_none()
    if not role:
        raise ValueError(f"Role '{role_slug}' does not exist.")

    # Check if user role already exists
    exist_res = await db.execute(
        select(UserRole).where(
            UserRole.user_id == user_id,
            UserRole.role_id == role.id,
            UserRole.project_id == project_id
        )
    )
    db_ur = exist_res.scalar_one_or_none()
    if db_ur:
        return db_ur

    db_ur = UserRole(
        user_id=user_id,
        role_id=role.id,
        project_id=project_id,
        assigned_by=assigned_by
    )
    db.add(db_ur)
    await db.flush()
    # NOTE: intentionally no commit() here — committing is the caller's
    # responsibility so this composes correctly inside larger transactions
    # (registration, invitation acceptance, role-assign endpoint) instead of
    # surprise-flushing whatever else is pending on the session at the time
    # this function happens to be called.
    return db_ur


async def check_user_permission(
    db: AsyncSession,
    user_id: int,
    permission_slug: str,
    project_id: Optional[int] = None
) -> bool:
    """
    Check if a user has a specific permission globally or scoped to a project.
    Superadmins always have all permissions.
    """
    # Get user roles
    result = await db.execute(
        select(UserRole)
        .where(UserRole.user_id == user_id)
        .options(
            selectinload(UserRole.role).selectinload(Role.role_permissions).selectinload(RolePermission.permission)
        )
    )
    user_roles = result.scalars().all()

    for ur in user_roles:
        # 1. Superadmin bypass
        if ur.role.slug == "superadmin":
            return True

        # 2. Check scope (matches project scope or is global/company level)
        if project_id is not None and ur.project_id is not None and ur.project_id != project_id:
            continue  # Wrong project scope

        # 3. Check permissions linked to this role
        for rp in ur.role.role_permissions:
            if rp.permission.slug == permission_slug:
                return True

    return False
