"""models/company.py — Company and Professional profile models"""
from datetime import datetime
from typing import Optional, TYPE_CHECKING
from sqlalchemy import String, Integer, DateTime, ForeignKey, Text, Enum as SAEnum
from sqlalchemy.orm import Mapped, mapped_column, relationship
from core.database import Base
import enum

if TYPE_CHECKING:
    from .user import User
    from .team import Team
    from .subscription import Subscription
    from .invitation import Invitation


class CompanySize(str, enum.Enum):
    micro = "1-10"
    small = "11-50"
    medium = "51-200"
    large = "201-1000"
    enterprise = "1000+"


class ProfessionType(str, enum.Enum):
    architect = "Architect"
    civil_engineer = "Civil Engineer"
    structural_engineer = "Structural Engineer"
    electrical_engineer = "Electrical Engineer"
    mechanical_engineer = "Mechanical Engineer"
    quantity_surveyor = "Quantity Surveyor"
    project_manager = "Project Manager"
    site_manager = "Site Manager"
    safety_officer = "Safety Officer"
    bim_specialist = "BIM Specialist"
    construction_supervisor = "Construction Supervisor"
    other = "Other"


class Company(Base):
    __tablename__ = "companies"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    registration_number: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    industry: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    size: Mapped[Optional[CompanySize]] = mapped_column(SAEnum(CompanySize), nullable=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    phone: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    address: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    website: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    logo_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    owner_user_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    members: Mapped[list["User"]] = relationship(
        "User", back_populates="company", foreign_keys="[User.company_id]"
    )
    teams: Mapped[list["Team"]] = relationship("Team", back_populates="company")
    subscriptions: Mapped[list["Subscription"]] = relationship("Subscription", back_populates="company")
    invitations: Mapped[list["Invitation"]] = relationship("Invitation", back_populates="company")


class Professional(Base):
    __tablename__ = "professionals"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True)
    first_name: Mapped[str] = mapped_column(String(100), nullable=False)
    last_name: Mapped[str] = mapped_column(String(100), nullable=False)
    profession: Mapped[ProfessionType] = mapped_column(SAEnum(ProfessionType), nullable=False)
    experience_years: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    specialization: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    bio: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    phone: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    location: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    linkedin_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="professional_profile")
