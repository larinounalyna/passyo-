"""schemas/invitation.py — Invitation schemas"""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr

from core.models.invitation import InvitationStatus


class InvitationCreate(BaseModel):
    invited_email: EmailStr
    role_slug: Optional[str] = "professional"


class InvitationOut(BaseModel):
    id: int
    company_id: int
    invited_by: int
    invited_email: EmailStr
    role_slug: Optional[str] = None
    token: str
    status: InvitationStatus
    expires_at: datetime
    accepted_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True
