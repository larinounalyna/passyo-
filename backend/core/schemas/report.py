"""schemas/report.py — Report request and response schemas"""
from datetime import datetime, date
from typing import Optional
from pydantic import BaseModel

from core.models.report import ReportType, ReportStatus


class ReportBase(BaseModel):
    type: ReportType
    title: str
    status: Optional[ReportStatus] = ReportStatus.draft
    content: Optional[str] = None
    report_date: Optional[date] = None
    file_url: Optional[str] = None


class ReportCreate(ReportBase):
    pass


class ReportUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    status: Optional[ReportStatus] = None
    file_url: Optional[str] = None


class ReportOut(ReportBase):
    id: int
    project_id: int
    created_by: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True
