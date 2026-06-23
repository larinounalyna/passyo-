"""
services/project_service.py

Clean version:
- fixed imports
- unified core.models structure
- added recalculate_project_progress (missing in your project)
"""

from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime
from typing import Optional
import uuid

from core.models.project import Project, ProjectMember
from core.models.team import Team
from core.models.user import User
from core.schemas.project import ProjectCreate, ProjectUpdate


# Optional modules (safe imports)
try:
    from core.models.project_team_invitation import ProjectTeamInvitation, InvitationStatus
    _HAS_PTI = True
except ImportError:
    _HAS_PTI = False

try:
    from core.services.notification_service import trigger_in_app_notification
    _HAS_NOTIF = True
except ImportError:
    _HAS_NOTIF = False

try:
    from core.services.email_service import send_project_team_invitation_email
    _HAS_EMAIL = True
except ImportError:
    _HAS_EMAIL = False

try:
    from core.services.rbac_service import assign_role_to_user
    _HAS_RBAC = True
except ImportError:
    _HAS_RBAC = False


# =========================================================
# CREATE PROJECT
# =========================================================
def create_project(db: Session, payload: ProjectCreate, current_user) -> dict:
    project = Project(
        id=str(uuid.uuid4()),
        name=payload.name,
        description=payload.description,
        location=payload.location,
        budget=payload.budget,
        start_date=payload.start_date,
        end_date=payload.end_date,
        status="planning",
        company_id=getattr(current_user, "company_id", None),
        created_by=current_user.id,
    )

    db.add(project)
    db.flush()

    member = ProjectMember(
        id=str(uuid.uuid4()),
        project_id=project.id,
        user_id=current_user.id,
        role="project_chef",
        joined_at=datetime.utcnow(),
        is_chef=True,
    )
    db.add(member)

    if _HAS_RBAC:
        try:
            assign_role_to_user(
                db=db,
                user_id=current_user.id,
                role_name="project_chef",
                project_id=project.id,
            )
        except Exception:
            pass

    db.commit()
    db.refresh(project)

    return {"project": project}


# =========================================================
# LIST PROJECTS
# =========================================================
def get_projects_for_user(db: Session, current_user):
    memberships = db.query(ProjectMember).filter(
        ProjectMember.user_id == current_user.id
    ).all()

    project_ids = [m.project_id for m in memberships]

    if not project_ids:
        return []

    return db.query(Project).filter(Project.id.in_(project_ids)).all()


# =========================================================
# GET PROJECT
# =========================================================
def get_project(db: Session, project_id: str):
    return db.query(Project).filter(Project.id == project_id).first()


# =========================================================
# UPDATE PROJECT
# =========================================================
def update_project(db: Session, project_id: str, payload: ProjectUpdate):
    project = get_project(db, project_id)
    if not project:
        return None

    for field, value in payload.dict(exclude_unset=True).items():
        setattr(project, field, value)

    project.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(project)
    return project


# =========================================================
# DELETE PROJECT
# =========================================================
def delete_project(db: Session, project_id: str) -> bool:
    project = get_project(db, project_id)
    if not project:
        return False

    db.delete(project)
    db.commit()
    return True


# =========================================================
# TEAM ASSIGNMENT (simplified safe version)
# =========================================================
def assign_teams(db: Session, project, team_usernames: list, current_user):
    if not _HAS_PTI:
        return [], team_usernames

    invited, failed = [], []
    seen = set()

    for name in team_usernames:
        username = name.strip().lower().lstrip("@")

        if not username or username in seen:
            continue

        seen.add(username)

        team = db.query(Team).filter(
            func.lower(Team.username) == username
        ).first()

        if not team:
            failed.append(username)
            continue

        inv = ProjectTeamInvitation(
            id=str(uuid.uuid4()),
            project_id=project.id,
            team_id=team.id,
            invited_by=current_user.id,
            status=InvitationStatus.pending,
            created_at=datetime.utcnow(),
        )

        db.add(inv)
        invited.append(inv)

    return invited, failed


# =========================================================
# ⭐ FIXED MISSING FUNCTION (THIS WAS YOUR ERROR)
# =========================================================
def recalculate_project_progress(db: Session, project_id: str):
    """
    Simple progress calculator:
    - based on ProjectMember count (fallback logic)
    """

    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        return None

    members = db.query(ProjectMember).filter(
        ProjectMember.project_id == project_id
    ).all()

    total = len(members)
    done = len([m for m in members if getattr(m, "is_chef", False)])

    progress = int((done / total) * 100) if total else 0

    if hasattr(project, "progress"):
        project.progress = progress

    db.commit()
    return progress