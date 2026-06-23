"""services/audit_service.py — Service to log actions for security compliance"""
import logging
from typing import Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession

from core.models.audit import AuditLog

logger = logging.getLogger(__name__)


async def log_activity(
    db: AsyncSession,
    user_id: Optional[int],
    action: str,
    resource_type: Optional[str] = None,
    resource_id: Optional[int] = None,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None,
    details: Optional[Dict[str, Any]] = None,
) -> AuditLog:
    """Persist an audit log entry in the database."""
    try:
        log = AuditLog(
            user_id=user_id,
            action=action,
            resource_type=resource_type,
            resource_id=resource_id,
            ip_address=ip_address,
            user_agent=user_agent,
            details=details,
        )
        db.add(log)
        await db.commit()
        await db.refresh(log)
        return log
    except Exception as e:
        await db.rollback()
        logger.error(f"Failed to record audit log for action '{action}': {e}")
        # Non-blocking fail so core actions don't crash on audit errors
        return None
