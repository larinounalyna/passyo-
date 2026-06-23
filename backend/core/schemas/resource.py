"""schemas/resource.py — Resource request and response schemas"""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel

from core.models.resource import ResourceType, ResourceStatus, OrderState


class ResourceBase(BaseModel):
    name: str
    type: ResourceType
    status: Optional[ResourceStatus] = ResourceStatus.available
    available: Optional[float] = 0.0
    total: Optional[float] = 0.0
    ordered: Optional[float] = 0.0
    order_state: Optional[OrderState] = OrderState.pending
    supply_for: Optional[str] = None
    note: Optional[str] = None


class ResourceCreate(ResourceBase):
    pass


class ResourceUpdate(BaseModel):
    name: Optional[str] = None
    type: Optional[ResourceType] = None
    status: Optional[ResourceStatus] = None
    available: Optional[float] = None
    total: Optional[float] = None
    ordered: Optional[float] = None
    order_state: Optional[OrderState] = None
    supply_for: Optional[str] = None
    note: Optional[str] = None


class ResourceOut(ResourceBase):
    id: int
    project_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
