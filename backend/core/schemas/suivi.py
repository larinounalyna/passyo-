"""schemas/suivi.py — Suivi document request and response schemas"""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel


# ─── Avenant (Amendments) ──────────────────────────────────────────────────
class AvenantBase(BaseModel):
    title: str
    description: Optional[str] = None
    price_impact: Optional[float] = 0.0
    planning_impact: Optional[int] = 0
    signatures: Optional[str] = None


class AvenantCreate(AvenantBase):
    pass


class AvenantOut(AvenantBase):
    id: int
    project_id: int
    created_at: datetime
    created_by: Optional[int] = None

    class Config:
        from_attributes = True


# ─── Attachment (Work Progress sheets) ────────────────────────────────────
class AttachmentBase(BaseModel):
    title: str
    quantity: Optional[float] = None
    unit: Optional[str] = None
    conductor_name: Optional[str] = None
    is_validated: Optional[bool] = False
    sketch_url: Optional[str] = None


class AttachmentCreate(AttachmentBase):
    pass


class AttachmentOut(AttachmentBase):
    id: int
    project_id: int
    created_at: datetime
    created_by: Optional[int] = None

    class Config:
        from_attributes = True


# ─── Situation (Billing Sheets) ───────────────────────────────────────────
class SituationBase(BaseModel):
    title: str
    billing_period: Optional[str] = None
    total_amount: Optional[float] = 0.0
    is_approved: Optional[bool] = False


class SituationCreate(SituationBase):
    pass


class SituationOut(SituationBase):
    id: int
    project_id: int
    approved_by: Optional[int] = None
    approved_at: Optional[datetime] = None
    created_at: datetime
    created_by: Optional[int] = None

    class Config:
        from_attributes = True
