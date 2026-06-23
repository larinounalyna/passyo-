"""schemas/subscription.py — Subscription schemas"""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel

from core.models.subscription import PlanType, SubscriptionStatus


class SubscriptionOut(BaseModel):
    id: int
    company_id: int
    plan: PlanType
    status: SubscriptionStatus
    seats: int
    price_per_month: Optional[float] = None
    trial_ends_at: Optional[datetime] = None
    expires_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True


class SubscriptionUpgradeRequest(BaseModel):
    plan: PlanType
    seats: Optional[int] = 1
