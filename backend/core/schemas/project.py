"""
schemas/project.py — Pydantic schemas for Projects.
"""

from pydantic import BaseModel, Field, validator
from typing import Optional, List
from datetime import date, datetime


class ProjectCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    location: Optional[str] = Field(None, max_length=300)
    budget: Optional[float] = Field(None, ge=0)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    team_usernames: Optional[List[str]] = Field(
        default=None,
        description="Team usernames to invite on project creation.",
    )

    @validator("end_date", always=True)
    def end_after_start(cls, end_date, values):
        start = values.get("start_date")
        if start and end_date and end_date < start:
            raise ValueError("end_date must be on or after start_date")
        return end_date

    @validator("team_usernames", pre=True, always=True)
    def normalise_usernames(cls, v):
        if v is None:
            return v
        seen, clean = set(), []
        for raw in v:
            u = str(raw).strip().lstrip("@").lower()
            if u and u not in seen:
                seen.add(u)
                clean.append(u)
        return clean or None


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    location: Optional[str] = Field(None, max_length=300)
    budget: Optional[float] = Field(None, ge=0)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[str] = None
    project_chef_id: Optional[int] = None


class ProjectOut(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    location: Optional[str] = None
    budget: Optional[float] = None
    budget_used: Optional[float] = 0.0
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: str
    progress: Optional[float] = 0.0
    estimated_cost: Optional[float] = None
    estimated_duration_days: Optional[int] = None
    company_id: Optional[int] = None
    created_by: int
    project_chef_id: Optional[int] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class ProjectMemberOut(BaseModel):
    id: int
    project_id: int
    user_id: int
    role: Optional[str] = None
    joined_at: Optional[datetime] = None

    class Config:
        from_attributes = True