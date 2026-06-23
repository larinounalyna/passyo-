"""models/resource.py — Resource model (equipment, materials, crew, fuel)"""
from datetime import datetime
from typing import Optional, TYPE_CHECKING
from sqlalchemy import String, Integer, DateTime, ForeignKey, Float, Enum as SAEnum
from sqlalchemy.orm import Mapped, mapped_column, relationship
from core.database import Base
import enum

if TYPE_CHECKING:
    from .project import Project


class ResourceType(str, enum.Enum):
    equipment = "equipment"
    material = "material"
    crew = "crew"
    fuel = "fuel"


class ResourceStatus(str, enum.Enum):
    available = "AVAILABLE"
    on_site = "ON_SITE"
    in_transit = "IN_TRANSIT"
    ordered = "ORDERED"
    maintenance = "MAINTENANCE"


class OrderState(str, enum.Enum):
    delivered = "Delivered"
    in_transit = "In Transit"
    pending = "Pending"
    backorder = "Backorder"


class Resource(Base):
    __tablename__ = "resources"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    project_id: Mapped[int] = mapped_column(Integer, ForeignKey("projects.id", ondelete="CASCADE"))
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    type: Mapped[ResourceType] = mapped_column(SAEnum(ResourceType), nullable=False)
    status: Mapped[ResourceStatus] = mapped_column(SAEnum(ResourceStatus), default=ResourceStatus.available)
    available: Mapped[float] = mapped_column(Float, default=0)
    total: Mapped[float] = mapped_column(Float, default=0)
    ordered: Mapped[float] = mapped_column(Float, default=0)
    order_state: Mapped[OrderState] = mapped_column(SAEnum(OrderState), default=OrderState.pending)
    supply_for: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    note: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    project: Mapped["Project"] = relationship("Project", back_populates="resources")
