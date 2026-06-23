"""schemas/project_team_invitation.py — Response schemas for team invitations."""

from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from enum import Enum


class InvitationStatusEnum(str, Enum):
    pending = "pending"
    accepted = "accepted"
    declined = "declined"
    expired = "expired"


class TeamBriefOut(BaseModel):
    id: int
    name: str
    username: Optional[str] = None
    chef_id: Optional[int] = None

    class Config:
        from_attributes = True


class ProjectTeamInvitationOut(BaseModel):
    id: int
    project_id: int
    team_id: int
    invited_by: int
    status: InvitationStatusEnum
    created_at: datetime
    team: Optional[TeamBriefOut] = None

    class Config:
        from_attributes = True


class TeamAssignmentResult(BaseModel):
    username: str
    status: str
    invitation_id: Optional[int] = None
    team_id: Optional[int] = None


class ProjectCreateResponse(BaseModel):
    project_id: int
    project_name: str
    status: str
    team_results: List[TeamAssignmentResult] = []
    failed_usernames: List[str] = []

    class Config:
        from_attributes = True