"""schemas/notification.py — Notification schemas"""
from datetime import datetime
from typing import Optional, Dict, Any
from pydantic import BaseModel, Field

from core.models.notification import NotificationType


class NotificationOut(BaseModel):
    id: int
    user_id: int
    type: NotificationType
    title: str
    message: str
    is_read: bool
    metadata: Optional[Dict[str, Any]] = Field(None, alias="metadata_")
    created_at: datetime

    class Config:
        from_attributes = True
        populate_by_name = True
