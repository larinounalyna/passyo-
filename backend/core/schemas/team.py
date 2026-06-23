"""schemas/team.py — Team request and response schemas"""
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, EmailStr

from core.models.team import TeamStatus


# ─── Nested user info ────────────────────────────────────────────────────────

class TeamMemberUserInfo(BaseModel):
    """Lightweight user profile embedded in TeamMemberOut."""
    id: int
    email: str
    avatar_url: Optional[str] = None
    # filled from professional_profile if it exists
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    full_name: Optional[str] = None
    profession: Optional[str] = None

    class Config:
        from_attributes = True


# ─── Team Schemas ─────────────────────────────────────────────────────────────

class TeamBase(BaseModel):
    name: str
    username: Optional[str] = None
    focus: Optional[str] = None
    department: Optional[str] = None
    location: Optional[str] = None
    lead_id: Optional[int] = None
    status: Optional[TeamStatus] = TeamStatus.active


class TeamCreate(TeamBase):
    pass


class TeamUpdate(BaseModel):
    name: Optional[str] = None
    username: Optional[str] = None
    focus: Optional[str] = None
    department: Optional[str] = None
    location: Optional[str] = None
    lead_id: Optional[int] = None
    status: Optional[TeamStatus] = None


class TeamOut(TeamBase):
    id: int
    company_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime
    # Computed at query time
    member_count: int = 0
    project_count: int = 0

    class Config:
        from_attributes = True


class TeamDetailOut(TeamOut):
    """Full team response with member list."""
    members: List["TeamMemberOut"] = []

    class Config:
        from_attributes = True


# ─── Team Member Schemas ──────────────────────────────────────────────────────

class TeamMemberCreate(BaseModel):
    user_id: int
    role: Optional[str] = None
    is_admin: Optional[bool] = False


class TeamMemberOut(BaseModel):
    id: int
    team_id: int
    user_id: int
    role: Optional[str] = None
    is_admin: bool = False
    joined_at: datetime
    user: Optional[TeamMemberUserInfo] = None

    class Config:
        from_attributes = True


class TeamMemberUpdate(BaseModel):
    role: Optional[str] = None
    is_admin: Optional[bool] = None


# ─── Team Project Schemas ─────────────────────────────────────────────────────

class TeamProjectCreate(BaseModel):
    project_id: int


# ─── Team Member Invitation Schemas ──────────────────────────────────────────

class TeamMemberInviteByEmail(BaseModel):
    email: EmailStr
    role: Optional[str] = None


class TeamMemberInvitationOut(BaseModel):
    id: int
    team_id: int
    invited_email: str
    role: Optional[str] = None
    status: str
    expires_at: datetime
    created_at: datetime

    class Config:
        from_attributes = True


# ─── User Search Result ───────────────────────────────────────────────────────

class UserSearchResult(BaseModel):
    id: int
    email: str
    full_name: Optional[str] = None
    profession: Optional[str] = None
    avatar_url: Optional[str] = None
    is_already_member: bool = False

    class Config:
        from_attributes = True


# Resolve forward references
TeamDetailOut.model_rebuild()
