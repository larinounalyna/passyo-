"""models/flag.py — DeadlineFlag model for project risk warnings"""
from datetime import datetime
from typing import Optional, TYPE_CHECKING
from sqlalchemy import String, Integer, DateTime, ForeignKey, Boolean, Float, Enum as SAEnum
from sqlalchemy.orm import Mapped, mapped_column, relationship
from core.database import Base
import enum

if TYPE_CHECKING:
    from .project import Project


class FlagSeverity(str, enum.Enum):
    info = "info"
    warning = "warning"
    critical = "critical"


class DeadlineFlag(Base):
    __tablename__ = "deadline_flags"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    project_id: Mapped[int] = mapped_column(Integer, ForeignKey("projects.id", ondelete="CASCADE"))
    severity: Mapped[FlagSeverity] = mapped_column(SAEnum(FlagSeverity), nullable=False)
    message: Mapped[str] = mapped_column(String(500), nullable=False)
    days_remaining: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    progress_at_flag: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    is_dismissed: Mapped[bool] = mapped_column(Boolean, default=False)
    triggered_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    dismissed_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)

    project: Mapped["Project"] = relationship("Project", back_populates="deadline_flags")
