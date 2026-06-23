"""schemas/calendar.py — Calendar event request and response schemas"""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel

from core.models.calendar import EventType


class CalendarEventBase(BaseModel):
    title: str
    description: Optional[str] = None
    start_dt: datetime
    end_dt: Optional[datetime] = None
    event_type: Optional[EventType] = EventType.other


class CalendarEventCreate(CalendarEventBase):
    pass


class CalendarEventUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    start_dt: Optional[datetime] = None
    end_dt: Optional[datetime] = None
    event_type: Optional[EventType] = None


class CalendarEventOut(CalendarEventBase):
    id: int
    project_id: int
    created_by: int
    created_at: datetime

    class Config:
        from_attributes = True
