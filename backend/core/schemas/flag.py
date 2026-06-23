"""schemas/flag.py — Deadline flag response schemas"""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel

from core.models.flag import FlagSeverity


class DeadlineFlagOut(BaseModel):
    id: int
    project_id: int
    severity: FlagSeverity
    message: str
    days_remaining: Optional[int] = None
    progress_at_flag: Optional[float] = None
    is_dismissed: bool
    triggered_at: datetime
    dismissed_at: Optional[datetime] = None

    class Config:
        from_attributes = True
