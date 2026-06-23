"""services/notification_service.py — Notification creation service"""
import logging
from typing import Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession

from core.models.notification import Notification, NotificationType

logger = logging.getLogger(__name__)


async def trigger_in_app_notification(
    db: AsyncSession,
    user_id: int,
    notification_type: NotificationType,
    title: str,
    message: str,
    metadata: Optional[Dict[str, Any]] = None,
) -> Notification:
    """Helper to persist a notification for a user."""
    try:
        db_notif = Notification(
            user_id=user_id,
            type=notification_type,
            title=title,
            message=message,
            metadata_=metadata,
        )
        db.add(db_notif)
        await db.commit()
        await db.refresh(db_notif)
        return db_notif
    except Exception as e:
        await db.rollback()
        logger.error(f"Failed to trigger notification for user {user_id}: {e}")
        raise e
