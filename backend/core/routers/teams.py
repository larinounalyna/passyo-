"""routers/teams.py — Complete team operations with admin roles, email invitations, user search"""
import secrets
from typing import List, Optional
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from sqlalchemy import func

from core.database import get_db
from core.models.user import User
from core.models.company import Professional
from core.models.team import Team, TeamMember, TeamProject, TeamMemberInvitation, TeamMemberInvitationStatus
from core.models.project_team_invitation import ProjectTeamInvitation, ProjectTeamInvitationStatus
from core.models.project import Project
from core.models.notification import NotificationType
from core.schemas.team import (
    TeamOut,
    TeamDetailOut,
    TeamCreate,
    TeamUpdate,
    TeamMemberOut,
    TeamMemberCreate,
    TeamMemberUpdate,
    TeamMemberUserInfo,
    TeamProjectCreate,
    TeamMemberInviteByEmail,
    TeamMemberInvitationOut,
    UserSearchResult,
)
from typing import List

from core.schemas.project import ProjectOut
from core.utils.project_helpers import serialize_project
from core.utils.dependencies import get_current_user
from core.services.notification_service import trigger_in_app_notification
from core.config import settings

router = APIRouter(prefix="/teams", tags=["Teams"])


# ─── Helpers ────────────────────────────────────────────────────────────────

def _build_user_info(user: User) -> TeamMemberUserInfo:
    prof = user.professional_profile
    if prof:
        full_name = f"{prof.first_name} {prof.last_name}".strip()
        return TeamMemberUserInfo(
            id=user.id,
            email=user.email,
            avatar_url=user.avatar_url,
            first_name=prof.first_name,
            last_name=prof.last_name,
            full_name=full_name or None,
            profession=prof.profession.value if prof.profession else None,
        )
    # Company user — use email as display name
    return TeamMemberUserInfo(
        id=user.id,
        email=user.email,
        avatar_url=user.avatar_url,
        full_name=user.email.split("@")[0],
    )


async def _get_member_count(team_id: int, db: AsyncSession) -> int:
    result = await db.execute(
        select(func.count()).select_from(TeamMember).where(TeamMember.team_id == team_id)
    )
    return result.scalar_one()


async def _get_project_count(team_id: int, db: AsyncSession) -> int:
    result = await db.execute(
        select(func.count()).select_from(TeamProject).where(TeamProject.team_id == team_id)
    )
    return result.scalar_one()


async def _enrich_team(team: Team, db: AsyncSession) -> dict:
    """Convert ORM team to dict with computed counts."""
    member_count = await _get_member_count(team.id, db)
    project_count = await _get_project_count(team.id, db)
    data = {
        "id": team.id,
        "name": team.name,
        "username": team.username,
        "focus": team.focus,
        "company_id": team.company_id,
        "department": team.department,
        "location": team.location,
        "lead_id": team.lead_id,
        "status": team.status,
        "created_at": team.created_at,
        "updated_at": team.updated_at,
        "member_count": member_count,
        "project_count": project_count,
    }
    return data


async def _enrich_member(member: TeamMember, db: AsyncSession) -> dict:
    """Fetch and embed user info into a TeamMember dict."""
    result = await db.execute(
        select(User)
        .where(User.id == member.user_id)
        .options(selectinload(User.professional_profile))
    )
    user = result.scalar_one_or_none()
    user_info = _build_user_info(user) if user else None
    return {
        "id": member.id,
        "team_id": member.team_id,
        "user_id": member.user_id,
        "role": member.role,
        "is_admin": member.is_admin,
        "joined_at": member.joined_at,
        "user": user_info,
    }


async def get_team_or_raise(team_id: int, user: User, db: AsyncSession) -> Team:
    result = await db.execute(select(Team).where(Team.id == team_id))
    team = result.scalar_one_or_none()
    if not team:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Team not found")

    # Company admin access
    if user.company_id and team.company_id == user.company_id:
        return team

    # Team member access
    mem = await db.execute(
        select(TeamMember).where(TeamMember.team_id == team_id, TeamMember.user_id == user.id)
    )
    if mem.scalar_one_or_none():
        return team

    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You do not have access to this team")


async def require_team_admin(team_id: int, user: User, db: AsyncSession) -> TeamMember:
    """Ensure the current user is a team admin (is_admin=True) or company admin."""
    result = await db.execute(select(Team).where(Team.id == team_id))
    team = result.scalar_one_or_none()
    if not team:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Team not found")

    # Company owner / admin can always manage
    if user.company_id and team.company_id == user.company_id:
        # Get or create a virtual admin membership for return value consistency
        mem_res = await db.execute(
            select(TeamMember).where(TeamMember.team_id == team_id, TeamMember.user_id == user.id)
        )
        mem = mem_res.scalar_one_or_none()
        if mem:
            return mem
        # Company admin who is not a member still has rights
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You must be a team member with admin rights to perform this action",
        )

    mem_res = await db.execute(
        select(TeamMember).where(TeamMember.team_id == team_id, TeamMember.user_id == user.id)
    )
    mem = mem_res.scalar_one_or_none()
    if not mem or not mem.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only team admins can perform this action",
        )
    return mem


# ─── Teams CRUD ─────────────────────────────────────────────────────────────

@router.get("", response_model=List[TeamOut])
@router.get("/", response_model=List[TeamOut])
async def list_teams(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List teams the current user has access to."""
    if current_user.company_id:
        result = await db.execute(select(Team).where(Team.company_id == current_user.company_id))
        teams = result.scalars().all()
    else:
        result = await db.execute(
            select(Team)
            .join(TeamMember, Team.id == TeamMember.team_id)
            .where(TeamMember.user_id == current_user.id)
        )
        teams = result.scalars().all()

    enriched = []
    for team in teams:
        data = await _enrich_team(team, db)
        enriched.append(TeamOut(**data))
    return enriched


@router.post("", response_model=TeamDetailOut, status_code=status.HTTP_201_CREATED)
@router.post("/", response_model=TeamDetailOut, status_code=status.HTTP_201_CREATED)
async def create_team(
    payload: TeamCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Create a new team. Both company accounts and individual professionals can
    create teams. Company accounts create company-scoped teams; professionals
    create personal teams.
    """
    username_val = payload.username.lower() if payload.username else None

    if username_val:
        # Check uniqueness within the same company (or globally for professionals)
        q = select(Team).where(Team.username == username_val)
        if current_user.company_id:
            q = q.where(Team.company_id == current_user.company_id)
        existing = await db.execute(q)
        if existing.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Team username already taken. Please choose a different one.",
            )

    db_team = Team(
        name=payload.name,
        username=username_val,
        focus=payload.focus,
        company_id=current_user.company_id,  # None for professionals
        department=payload.department,
        location=payload.location,
        lead_id=payload.lead_id or current_user.id,
        status=payload.status,
    )
    db.add(db_team)
    await db.flush()

    # Creator is automatically the first admin member
    creator_member = TeamMember(
        team_id=db_team.id,
        user_id=current_user.id,
        role="Team Lead",
        is_admin=True,
    )
    db.add(creator_member)
    await db.commit()
    await db.refresh(db_team)

    # Build enriched response
    team_data = await _enrich_team(db_team, db)
    member_data = await _enrich_member(creator_member, db)
    return TeamDetailOut(**team_data, members=[TeamMemberOut(**member_data)])


@router.get("/member/projects", response_model=List[ProjectOut])
async def get_user_team_projects(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Get all projects assigned to teams that the current user is a member of.
    This includes projects from all teams the user belongs to.
    """
    # Get all teams the user is a member of
    teams_res = await db.execute(
        select(TeamMember.team_id).where(TeamMember.user_id == current_user.id)
    )
    team_ids = teams_res.scalars().all()

    if not team_ids:
        return []

    # Get all projects assigned to those teams
    proj_res = await db.execute(
        select(Project)
        .join(TeamProject, TeamProject.project_id == Project.id)
        .where(TeamProject.team_id.in_(team_ids))
        .distinct()
    )
    projects = proj_res.scalars().all()

    return [serialize_project(p) for p in projects]


@router.get("/search", response_model=List[TeamOut])
async def search_teams(
    q: str = Query(..., min_length=1),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Search teams by username (for project assignment)."""
    result = await db.execute(
        select(Team).where(Team.username.ilike(f"%{q.lower()}%"))
    )
    teams = result.scalars().all()
    enriched = []
    for team in teams:
        data = await _enrich_team(team, db)
        enriched.append(TeamOut(**data))
    return enriched


@router.get("/{id}", response_model=TeamDetailOut)
async def get_team(
    id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    team = await get_team_or_raise(id, current_user, db)
    team_data = await _enrich_team(team, db)

    # Load members with user info
    mem_result = await db.execute(select(TeamMember).where(TeamMember.team_id == id))
    members_orm = mem_result.scalars().all()
    members_out = []
    for m in members_orm:
        md = await _enrich_member(m, db)
        members_out.append(TeamMemberOut(**md))

    return TeamDetailOut(**team_data, members=members_out)


@router.put("/{id}", response_model=TeamOut)
async def update_team(
    id: int,
    payload: TeamUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await require_team_admin(id, current_user, db)
    result = await db.execute(select(Team).where(Team.id == id))
    team = result.scalar_one_or_none()
    if not team:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Team not found")

    for field, val in payload.dict(exclude_unset=True).items():
        setattr(team, field, val)

    await db.commit()
    await db.refresh(team)
    data = await _enrich_team(team, db)
    return TeamOut(**data)


@router.delete("/{id}")
async def delete_team(
    id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await require_team_admin(id, current_user, db)
    result = await db.execute(select(Team).where(Team.id == id))
    team = result.scalar_one_or_none()
    if not team:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Team not found")
    await db.delete(team)
    await db.commit()
    return {"message": "Team deleted successfully"}


# ─── Members ────────────────────────────────────────────────────────────────

@router.get("/{id}/members", response_model=List[TeamMemberOut])
async def list_team_members(
    id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await get_team_or_raise(id, current_user, db)
    result = await db.execute(select(TeamMember).where(TeamMember.team_id == id))
    members_orm = result.scalars().all()
    out = []
    for m in members_orm:
        md = await _enrich_member(m, db)
        out.append(TeamMemberOut(**md))
    return out


@router.post("/{id}/members", response_model=TeamMemberOut, status_code=status.HTTP_201_CREATED)
async def add_team_member(
    id: int,
    payload: TeamMemberCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Add a member directly by user_id. Only admins can do this."""
    await require_team_admin(id, current_user, db)

    # Verify user exists
    user_res = await db.execute(select(User).where(User.id == payload.user_id))
    target_user = user_res.scalar_one_or_none()
    if not target_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    # Check duplicate
    exist_res = await db.execute(
        select(TeamMember).where(TeamMember.team_id == id, TeamMember.user_id == payload.user_id)
    )
    if exist_res.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="User is already a member of this team")

    db_member = TeamMember(
        team_id=id,
        user_id=payload.user_id,
        role=payload.role,
        is_admin=payload.is_admin or False,
    )
    db.add(db_member)

    # Notify the new member
    try:
        team_res = await db.execute(select(Team).where(Team.id == id))
        team = team_res.scalar_one()
        await trigger_in_app_notification(
            db=db,
            user_id=payload.user_id,
            notification_type=NotificationType.team_invitation,
            title="Added to a team",
            message=f"You have been added to team '{team.name}'.",
            metadata={"team_id": id},
        )
    except Exception:
        pass  # Non-fatal

    await db.commit()
    await db.refresh(db_member)
    md = await _enrich_member(db_member, db)
    return TeamMemberOut(**md)


@router.patch("/{id}/members/{uid}", response_model=TeamMemberOut)
async def update_team_member(
    id: int,
    uid: int,
    payload: TeamMemberUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update a member's role or admin status. Only admins can do this."""
    await require_team_admin(id, current_user, db)
    result = await db.execute(
        select(TeamMember).where(TeamMember.team_id == id, TeamMember.user_id == uid)
    )
    member = result.scalar_one_or_none()
    if not member:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Member not found in team")

    if payload.role is not None:
        member.role = payload.role
    if payload.is_admin is not None:
        member.is_admin = payload.is_admin

    await db.commit()
    await db.refresh(member)
    md = await _enrich_member(member, db)
    return TeamMemberOut(**md)


@router.delete("/{id}/members/{uid}")
async def remove_team_member(
    id: int,
    uid: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Remove a member. Admins can remove others; members can remove themselves."""
    team = await get_team_or_raise(id, current_user, db)
    _ = team  # used for access check

    # Allow self-removal
    if uid != current_user.id:
        await require_team_admin(id, current_user, db)

    result = await db.execute(
        select(TeamMember).where(TeamMember.team_id == id, TeamMember.user_id == uid)
    )
    member = result.scalar_one_or_none()
    if not member:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Member not found in team")

    await db.delete(member)
    await db.commit()
    return {"message": "Member removed from team"}


# ─── Email Invitations ───────────────────────────────────────────────────────

@router.post("/{id}/invite", response_model=TeamMemberInvitationOut, status_code=status.HTTP_201_CREATED)
async def invite_member_by_email(
    id: int,
    payload: TeamMemberInviteByEmail,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Send an email invitation to join the team. Only admins can send invitations.
    If the email belongs to an existing user, they also get an in-app notification.
    """
    await require_team_admin(id, current_user, db)

    team_res = await db.execute(select(Team).where(Team.id == id))
    team = team_res.scalar_one_or_none()
    if not team:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Team not found")

    # Check if already a member
    user_res = await db.execute(select(User).where(User.email == payload.email))
    existing_user = user_res.scalar_one_or_none()
    if existing_user:
        mem_check = await db.execute(
            select(TeamMember).where(TeamMember.team_id == id, TeamMember.user_id == existing_user.id)
        )
        if mem_check.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="This user is already a member of the team",
            )

    # Check for pending invite
    pending_check = await db.execute(
        select(TeamMemberInvitation).where(
            TeamMemberInvitation.team_id == id,
            TeamMemberInvitation.invited_email == payload.email,
            TeamMemberInvitation.status == TeamMemberInvitationStatus.pending,
        )
    )
    if pending_check.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A pending invitation already exists for this email",
        )

    token = secrets.token_urlsafe(32)
    invitation = TeamMemberInvitation(
        team_id=id,
        invited_by=current_user.id,
        invited_email=payload.email,
        token=token,
        role=payload.role,
        expires_at=datetime.utcnow() + timedelta(days=7),
    )
    db.add(invitation)

    # Send email
    try:
        from core.services.email_service import _base_template, send_email

        inviter_name = ""
        if current_user.professional_profile:
            p = current_user.professional_profile
            inviter_name = f"{p.first_name} {p.last_name}".strip()

        accept_url = f"{settings.frontend_url}/teams/accept-invite?token={token}"
        role_text = f" as <strong>{payload.role}</strong>" if payload.role else ""
        from_text = f" from {inviter_name}" if inviter_name else ""
        content = f"""
        <p>You've received an invitation{from_text} to join team
        <strong>{team.name}</strong>{role_text} on Passyo.</p>
        <p><a href="{accept_url}" class="btn">Accept Invitation</a></p>
        <p>Or copy this link: {accept_url}</p>
        <p>This invitation expires in <strong>7 days</strong>.</p>
        """
        html = _base_template(f"You're invited to join {team.name}", content)
        await send_email(
            payload.email,
            f"Invitation to join team '{team.name}' on Passyo",
            html,
        )
    except Exception:
        pass  # Email failure is non-fatal; invitation is still saved

    # In-app notification if user exists on the platform
    if existing_user:
        try:
            await trigger_in_app_notification(
                db=db,
                user_id=existing_user.id,
                notification_type=NotificationType.team_invitation,
                title=f"Team invitation: {team.name}",
                message=f"You have been invited to join team '{team.name}'.",
                metadata={"team_id": id, "token": token},
            )
        except Exception:
            pass

    await db.commit()
    await db.refresh(invitation)
    return TeamMemberInvitationOut(
        id=invitation.id,
        team_id=invitation.team_id,
        invited_email=invitation.invited_email,
        role=invitation.role,
        status=invitation.status.value,
        expires_at=invitation.expires_at,
        created_at=invitation.created_at,
    )


@router.get("/{id}/invitations", response_model=List[TeamMemberInvitationOut])
async def list_team_invitations(
    id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List pending invitations for a team. Only admins."""
    await require_team_admin(id, current_user, db)
    result = await db.execute(
        select(TeamMemberInvitation)
        .where(
            TeamMemberInvitation.team_id == id,
            TeamMemberInvitation.status == TeamMemberInvitationStatus.pending,
        )
        .order_by(TeamMemberInvitation.created_at.desc())
    )
    invites = result.scalars().all()
    return [
        TeamMemberInvitationOut(
            id=inv.id,
            team_id=inv.team_id,
            invited_email=inv.invited_email,
            role=inv.role,
            status=inv.status.value,
            expires_at=inv.expires_at,
            created_at=inv.created_at,
        )
        for inv in invites
    ]


@router.delete("/{id}/invitations/{invite_id}")
async def cancel_team_invitation(
    id: int,
    invite_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Cancel a pending invitation. Only admins."""
    await require_team_admin(id, current_user, db)
    result = await db.execute(
        select(TeamMemberInvitation).where(
            TeamMemberInvitation.id == invite_id,
            TeamMemberInvitation.team_id == id,
        )
    )
    invite = result.scalar_one_or_none()
    if not invite:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invitation not found")
    invite.status = TeamMemberInvitationStatus.declined
    await db.commit()
    return {"message": "Invitation cancelled"}


# ─── Accept Invitation (public token endpoint) ───────────────────────────────

@router.post("/member-invitations/{token}/accept")
async def accept_team_member_invitation(
    token: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Accept a team membership invitation via token.
    The current user's email must match the invitation email.
    """
    result = await db.execute(
        select(TeamMemberInvitation)
        .where(
            TeamMemberInvitation.token == token,
            TeamMemberInvitation.status == TeamMemberInvitationStatus.pending,
            TeamMemberInvitation.expires_at > datetime.utcnow(),
        )
        .options(selectinload(TeamMemberInvitation.team))
    )
    invitation = result.scalar_one_or_none()
    if not invitation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invalid or expired invitation link",
        )

    if invitation.invited_email.lower() != current_user.email.lower():
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This invitation was sent to a different email address",
        )

    # Check duplicate membership
    exist = await db.execute(
        select(TeamMember).where(
            TeamMember.team_id == invitation.team_id,
            TeamMember.user_id == current_user.id,
        )
    )
    if not exist.scalar_one_or_none():
        db.add(
            TeamMember(
                team_id=invitation.team_id,
                user_id=current_user.id,
                role=invitation.role,
                is_admin=False,
            )
        )

    invitation.status = TeamMemberInvitationStatus.accepted
    invitation.accepted_at = datetime.utcnow()
    await db.commit()

    return {
        "message": "You have successfully joined the team",
        "team_id": invitation.team_id,
        "team_name": invitation.team.name,
    }


# ─── User Search ──────────────────────────────────────────────────────────────

@router.get("/{id}/users/search", response_model=List[UserSearchResult])
async def search_users_for_team(
    id: int,
    q: str = Query(..., min_length=2),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Search users by name or email to add them to a team.
    Only admins can discover users.
    Returns whether each user is already a member.
    """
    await require_team_admin(id, current_user, db)

    # Get current member IDs for "already member" flag
    mem_res = await db.execute(select(TeamMember.user_id).where(TeamMember.team_id == id))
    member_ids = set(mem_res.scalars().all())

    # Search by email
    user_result = await db.execute(
        select(User)
        .where(User.email.ilike(f"%{q}%"))
        .options(selectinload(User.professional_profile))
        .limit(15)
    )
    users_by_email = user_result.scalars().all()

    # Search by name (professionals only)
    name_result = await db.execute(
        select(User)
        .join(Professional, User.id == Professional.user_id)
        .where(
            (Professional.first_name.ilike(f"%{q}%"))
            | (Professional.last_name.ilike(f"%{q}%"))
        )
        .options(selectinload(User.professional_profile))
        .limit(15)
    )
    users_by_name = name_result.scalars().all()

    # Merge, deduplicate
    seen = set()
    all_users = []
    for u in [*users_by_email, *users_by_name]:
        if u.id not in seen and u.id != current_user.id:
            seen.add(u.id)
            all_users.append(u)

    results = []
    for u in all_users[:20]:
        info = _build_user_info(u)
        results.append(
            UserSearchResult(
                id=u.id,
                email=u.email,
                full_name=info.full_name,
                profession=info.profession,
                avatar_url=u.avatar_url,
                is_already_member=u.id in member_ids,
            )
        )
    return results


# ─── Team Projects ───────────────────────────────────────────────────────────

@router.post("/{id}/projects", status_code=status.HTTP_201_CREATED)
async def assign_project_to_team(
    id: int,
    payload: TeamProjectCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await require_team_admin(id, current_user, db)

    exist_res = await db.execute(
        select(TeamProject).where(
            TeamProject.team_id == id, TeamProject.project_id == payload.project_id
        )
    )
    if exist_res.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Project already assigned to this team")

    db_tp = TeamProject(team_id=id, project_id=payload.project_id)
    db.add(db_tp)
    await db.commit()
    return {"message": "Project assigned to team successfully"}


# ─── Project-Team Invitation (team chef accepts project invitation) ───────────

@router.post("/invitations/{token}/accept")
async def accept_project_team_invitation(
    token: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ProjectTeamInvitation)
        .where(
            ProjectTeamInvitation.token == token,
            ProjectTeamInvitation.status == ProjectTeamInvitationStatus.pending,
            ProjectTeamInvitation.expires_at > datetime.utcnow(),
        )
        .options(selectinload(ProjectTeamInvitation.team))
    )
    invitation = result.scalar_one_or_none()
    if not invitation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invalid or expired invitation")

    team = invitation.team
    if team.lead_id and team.lead_id != current_user.id:
        # Also allow team admins
        admin_check = await db.execute(
            select(TeamMember).where(
                TeamMember.team_id == team.id,
                TeamMember.user_id == current_user.id,
                TeamMember.is_admin == True,  # noqa: E712
            )
        )
        if not admin_check.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only the team lead or an admin can accept project invitations",
            )

    invitation.status = ProjectTeamInvitationStatus.accepted
    invitation.accepted_at = datetime.utcnow()

    exist = await db.execute(
        select(TeamProject).where(
            TeamProject.team_id == invitation.team_id,
            TeamProject.project_id == invitation.project_id,
        )
    )
    if not exist.scalar_one_or_none():
        db.add(TeamProject(team_id=invitation.team_id, project_id=invitation.project_id))

    await db.commit()
    return {"message": "Project invitation accepted", "project_id": invitation.project_id}