"""routers/suivi.py — Suivi endpoints: Avenants, Attachments, Situations."""
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from core.database import get_db
from core.models.suivi import Avenant, Attachment, Situation
from core.models.user import User
from core.schemas.suivi import (
    AvenantCreate,
    AvenantOut,
    AttachmentCreate,
    AttachmentOut,
    SituationCreate,
    SituationOut,
)
from core.utils.dependencies import get_current_user
from core.utils.project_helpers import require_project_access


# Extended schemas that include project_id in the request body
class AvenantCreateWithProject(AvenantCreate):
    project_id: int


class AttachmentCreateWithProject(AttachmentCreate):
    project_id: int

router = APIRouter(prefix="/suivi", tags=["Suivi"])


# ─── Avenants ────────────────────────────────────────────────────────────────

@router.get("/avenants/{project_id}", response_model=List[AvenantOut])
async def list_avenants(
    project_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await require_project_access(project_id, current_user, db)
    result = await db.execute(
        select(Avenant).where(Avenant.project_id == project_id).order_by(Avenant.created_at.desc())
    )
    return result.scalars().all()


@router.post("/avenants", response_model=AvenantOut, status_code=status.HTTP_201_CREATED)
@router.post("/avenants/", response_model=AvenantOut, status_code=status.HTTP_201_CREATED)
async def create_avenant(
    payload: AvenantCreateWithProject,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await require_project_access(payload.project_id, current_user, db)
    avenant = Avenant(
        project_id=payload.project_id,
        created_by=current_user.id,
        **payload.dict(exclude={"project_id"}),
    )
    db.add(avenant)
    await db.commit()
    await db.refresh(avenant)
    return avenant


@router.delete("/avenants/{avenant_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_avenant(
    avenant_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Avenant).where(Avenant.id == avenant_id))
    avenant = result.scalar_one_or_none()
    if not avenant:
        raise HTTPException(status_code=404, detail="Avenant not found")
    await require_project_access(avenant.project_id, current_user, db)
    await db.delete(avenant)
    await db.commit()


# ─── Attachments ─────────────────────────────────────────────────────────────

@router.get("/attachments/{project_id}", response_model=List[AttachmentOut])
async def list_attachments(
    project_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await require_project_access(project_id, current_user, db)
    result = await db.execute(
        select(Attachment).where(Attachment.project_id == project_id).order_by(Attachment.created_at.desc())
    )
    return result.scalars().all()


@router.post("/attachments", response_model=AttachmentOut, status_code=status.HTTP_201_CREATED)
@router.post("/attachments/", response_model=AttachmentOut, status_code=status.HTTP_201_CREATED)
async def create_attachment(
    payload: AttachmentCreateWithProject,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await require_project_access(payload.project_id, current_user, db)
    attachment = Attachment(
        project_id=payload.project_id,
        created_by=current_user.id,
        **payload.dict(exclude={"project_id"}),
    )
    db.add(attachment)
    await db.commit()
    await db.refresh(attachment)
    return attachment


@router.patch("/attachments/{attachment_id}/validate", response_model=AttachmentOut)
async def validate_attachment(
    attachment_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Attachment).where(Attachment.id == attachment_id))
    attachment = result.scalar_one_or_none()
    if not attachment:
        raise HTTPException(status_code=404, detail="Attachment not found")
    await require_project_access(attachment.project_id, current_user, db)
    attachment.is_validated = not attachment.is_validated
    await db.commit()
    await db.refresh(attachment)
    return attachment


@router.delete("/attachments/{attachment_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_attachment(
    attachment_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Attachment).where(Attachment.id == attachment_id))
    attachment = result.scalar_one_or_none()
    if not attachment:
        raise HTTPException(status_code=404, detail="Attachment not found")
    await require_project_access(attachment.project_id, current_user, db)
    await db.delete(attachment)
    await db.commit()


# ─── Situations ───────────────────────────────────────────────────────────────

@router.get("/situations/{project_id}", response_model=List[SituationOut])
async def list_situations(
    project_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await require_project_access(project_id, current_user, db)
    result = await db.execute(
        select(Situation).where(Situation.project_id == project_id).order_by(Situation.created_at.desc())
    )
    return result.scalars().all()


@router.post("/situations", response_model=SituationOut, status_code=status.HTTP_201_CREATED)
@router.post("/situations/", response_model=SituationOut, status_code=status.HTTP_201_CREATED)
async def create_situation(
    payload: SituationCreate,
    project_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await require_project_access(project_id, current_user, db)
    situation = Situation(
        project_id=project_id,
        created_by=current_user.id,
        **payload.dict(),
    )
    db.add(situation)
    await db.commit()
    await db.refresh(situation)
    return situation