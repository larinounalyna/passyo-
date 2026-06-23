"""models/project.py — Project and ProjectMember models"""
from datetime import datetime, date
from typing import Optional, TYPE_CHECKING
from sqlalchemy import String, Integer, DateTime, ForeignKey, Text, Date, Float, Enum as SAEnum
from sqlalchemy.orm import Mapped, mapped_column, relationship
from core.database import Base
import enum

if TYPE_CHECKING:
    from .user import User
    from .task import Task
    from .suivi import Avenant, Attachment, Situation
    from .calendar import CalendarEvent
    from .resource import Resource
    from .report import Report
    from .flag import DeadlineFlag


class ProjectStatus(str, enum.Enum):
    active = "active"
    on_track = "on_track"
    risk = "risk"
    blocked = "blocked"
    completed = "completed"
    archived = "archived"


class Project(Base):
    __tablename__ = "projects"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    location: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    budget: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    start_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    end_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    status: Mapped[ProjectStatus] = mapped_column(SAEnum(ProjectStatus), default=ProjectStatus.active)
    progress: Mapped[float] = mapped_column(Float, default=0.0)
    budget_used: Mapped[float] = mapped_column(Float, default=0.0)
    late_by_days: Mapped[int] = mapped_column(Integer, default=0)

    # Algerian construction metadata
    maitre_oeuvre: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    maitre_ouvrage: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    entreprise_realisation: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    construction_system: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)

    # Estimation overview from imported files
    estimated_cost: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    estimated_duration_days: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    # Ownership
    company_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("companies.id"), nullable=True)
    created_by: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), nullable=False)
    project_chef_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("users.id"), nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    creator: Mapped["User"] = relationship("User", foreign_keys=[created_by])
    members: Mapped[list["ProjectMember"]] = relationship("ProjectMember", back_populates="project", cascade="all, delete-orphan")
    tasks: Mapped[list["Task"]] = relationship("Task", back_populates="project", cascade="all, delete-orphan")
    avenants: Mapped[list["Avenant"]] = relationship("Avenant", back_populates="project", cascade="all, delete-orphan")
    attachments: Mapped[list["Attachment"]] = relationship("Attachment", back_populates="project", cascade="all, delete-orphan")
    situations: Mapped[list["Situation"]] = relationship("Situation", back_populates="project", cascade="all, delete-orphan")
    events: Mapped[list["CalendarEvent"]] = relationship("CalendarEvent", back_populates="project", cascade="all, delete-orphan")
    resources: Mapped[list["Resource"]] = relationship("Resource", back_populates="project", cascade="all, delete-orphan")
    reports: Mapped[list["Report"]] = relationship("Report", back_populates="project", cascade="all, delete-orphan")
    deadline_flags: Mapped[list["DeadlineFlag"]] = relationship("DeadlineFlag", back_populates="project", cascade="all, delete-orphan")
    files: Mapped[list["ProjectFile"]] = relationship("ProjectFile", back_populates="project", cascade="all, delete-orphan")
    team_invitations: Mapped[list["ProjectTeamInvitation"]] = relationship(
        "ProjectTeamInvitation", back_populates="project", cascade="all, delete-orphan"
    )


class ProjectMember(Base):
    __tablename__ = "project_members"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    project_id: Mapped[int] = mapped_column(Integer, ForeignKey("projects.id", ondelete="CASCADE"))
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"))
    role: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    joined_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    project: Mapped[Project] = relationship("Project", back_populates="members")
    user: Mapped["User"] = relationship("User")
