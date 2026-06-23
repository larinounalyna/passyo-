"""routers/subscriptions.py — Subscription management"""
from typing import List
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, status

from core.database import get_db
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from core.models.user import User
from core.models.subscription import Subscription, PlanType, SubscriptionStatus
from core.schemas.subscription import SubscriptionOut, SubscriptionUpgradeRequest
from core.utils.dependencies import get_current_user

router = APIRouter(prefix="/subscriptions", tags=["Subscriptions"])

PLANS_METADATA = [
    {
        "plan": PlanType.free,
        "name": "Free Plan",
        "price": 0,
        "seats": 1,
        "features": ["Basic projects (max 2)", "No AI Chatbot"],
    },
    {
        "plan": PlanType.individual,
        "name": "Individual",
        "price": 19,
        "seats": 1,
        "features": ["All core features", "1 user limit"],
    },
    {
        "plan": PlanType.team,
        "name": "Team Plan",
        "price": 49,
        "seats": 5,
        "features": ["Shared projects", "Company workspace", "AI Chatbot", "Up to 5 seats default"],
    },
    {
        "plan": PlanType.enterprise,
        "name": "Enterprise",
        "price": 199,
        "seats": 999,
        "features": ["Unlimited seats", "SLA support", "Dedicated customization"],
    },
]


@router.get("/plans")
async def list_plans(current_user: User = Depends(get_current_user)):
    return PLANS_METADATA


@router.get("/me", response_model=SubscriptionOut)
async def get_my_subscription(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not current_user.company_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only company accounts have active subscriptions",
        )

    result = await db.execute(
        select(Subscription).where(
            Subscription.company_id == current_user.company_id,
            Subscription.status == SubscriptionStatus.active,
        )
    )
    sub = result.scalar_one_or_none()
    if not sub:
        # Create default free plan if none exists
        sub = Subscription(
            company_id=current_user.company_id,
            plan=PlanType.free,
            status=SubscriptionStatus.active,
            seats=1,
            price_per_month=0.0,
            expires_at=datetime.utcnow() + timedelta(days=365 * 10),  # basically forever
        )
        db.add(sub)
        await db.commit()
        await db.refresh(sub)

    return sub


@router.post("/upgrade", response_model=SubscriptionOut)
async def upgrade_subscription(
    payload: SubscriptionUpgradeRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not current_user.company_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only company accounts can manage subscriptions",
        )

    # Fetch active subscription
    result = await db.execute(
        select(Subscription).where(
            Subscription.company_id == current_user.company_id
        )
    )
    sub = result.scalar_one_or_none()

    plan_meta = next((p for p in PLANS_METADATA if p["plan"] == payload.plan), None)
    if not plan_meta:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid plan type",
        )

    if not sub:
        sub = Subscription(company_id=current_user.company_id)
        db.add(sub)

    sub.plan = payload.plan
    sub.status = SubscriptionStatus.active
    sub.seats = max(payload.seats or 1, plan_meta["seats"])
    sub.price_per_month = plan_meta["price"]
    sub.expires_at = datetime.utcnow() + timedelta(days=30)
    sub.updated_at = datetime.utcnow()

    await db.commit()
    await db.refresh(sub)
    return sub


@router.post("/cancel", response_model=SubscriptionOut)
async def cancel_subscription(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not current_user.company_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only company accounts can manage subscriptions",
        )

    result = await db.execute(
        select(Subscription).where(
            Subscription.company_id == current_user.company_id,
            Subscription.status == SubscriptionStatus.active,
        )
    )
    sub = result.scalar_one_or_none()
    if not sub:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No active subscription found",
        )

    sub.status = SubscriptionStatus.canceled
    sub.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(sub)
    return sub
