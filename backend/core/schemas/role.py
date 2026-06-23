"""schemas/role.py — Role and Permission request/response schemas"""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class RoleOut(BaseModel):
    id: int
    name: str
    slug: str
    description: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class PermissionOut(BaseModel):
    id: int
    name: str
    slug: str
    description: Optional[str] = None

    class Config:
        from_attributes = True


class RoleAssignRequest(BaseModel):
    user_id: int
    role_slug: str
    project_id: Optional[int] = None
