"""schemas/company.py — Company schemas"""
from typing import Optional
from pydantic import BaseModel, EmailStr

from core.models.company import CompanySize


class CompanyUpdate(BaseModel):
    name: Optional[str] = None
    registration_number: Optional[str] = None
    industry: Optional[str] = None
    size: Optional[CompanySize] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    website: Optional[str] = None
    logo_url: Optional[str] = None


class CompanyStatsOut(BaseModel):
    projects_count: int
    active_projects_count: int
    total_budget: float
    budget_used: float
    members_count: int
    tasks_todo: int
    tasks_in_progress: int
    tasks_done: int
