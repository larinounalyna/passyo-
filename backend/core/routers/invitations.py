"""routers/invitations.py — Company member invitations"""
from typing import List
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks

from core.database import get_db
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from core.models.user import User
from core.models.company import Company
from core.models.invitation import Invitation, InvitationStatus
from core.models.notification import NotificationType
from core.schemas.invitation import InvitationOut, InvitationCreate
from core.utils.dependencies import get_current_user
from core.utils.security import generate_secure_token
from core.services.email_service import send_invitation_email
from core.services.rbac_service import assign_role_to_user
from core.services.notification_service import trigger_in_app_notification

router = APIRouter(prefix="/invitations", tags=["Invitations"])


@router.get("", response_model=List[InvitationOut])
@router.get("/", response_model=List[InvitationOut])
async def list_sent_invitations(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not current_user.company_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only company accounts can access invitations",
        )
    result = await db.execute(
        select(Invitation).where(
            Invitation.company_id == current_user.company_id
        )
    )
    return result.scalars().all()


@router.post("", response_model=InvitationOut, status_code=status.HTTP_201_CREATED)
@router.post("/", response_model=InvitationOut, status_code=status.HTTP_201_CREATED)
async def invite_professional(
    payload: InvitationCreate,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not current_user.company_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only company accounts can invite users",
        )

    # Check if user is already in this company
    result = await db.execute(
        select(User).where(
            User.email == payload.invited_email,
            User.company_id == current_user.company_id
        )
    )
    if result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User is already a member of your company",
        )

    # Cancel previous pending invitations for this email
    existing_inv = await db.execute(
        select(Invitation).where(
            Invitation.company_id == current_user.company_id,
            Invitation.invited_email == payload.invited_email,
            Invitation.status == InvitationStatus.pending,
        )
    )
    for inv in existing_inv.scalars().all():
        inv.status = InvitationStatus.canceled

    # Get company info
    comp_res = await db.execute(select(Company).where(Company.id == current_user.company_id))
    company = comp_res.scalar_one()

    # Generate new invitation
    token = generate_secure_token()
    db_inv = Invitation(
        company_id=current_user.company_id,
        invited_by=current_user.id,
        invited_email=payload.invited_email,
        role_slug=payload.role_slug,
        token=token,
        status=InvitationStatus.pending,
        expires_at=datetime.utcnow() + timedelta(days=7),
    )
    db.add(db_inv)
    await db.commit()
    await db.refresh(db_inv)

    # Send invitation email
    background_tasks.add_task(
        send_invitation_email,
        email=payload.invited_email,
        company_name=company.name,
        token=token,
        inviter_name=company.name,
    )

    return db_inv


@router.delete("/{id}")
async def cancel_invitation(
    id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not current_user.company_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only company accounts can manage invitations",
        )
    result = await db.execute(
        select(Invitation).where(
            Invitation.id == id,
            Invitation.company_id == current_user.company_id
        )
    )
    inv = result.scalar_one_or_none()
    if not inv:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invitation not found",
        )

    inv.status = InvitationStatus.canceled
    await db.commit()
    return {"message": "Invitation canceled successfully"}


@router.get("/accept/{token}")
async def validate_invitation_token(
    token: str,
    db: AsyncSession = Depends(get_db),
):
    """Public endpoint to validate an invitation link before registration/acceptance"""
    result = await db.execute(
        select(Invitation)
        .where(
            Invitation.token == token,
            Invitation.status == InvitationStatus.pending,
            Invitation.expires_at > datetime.utcnow(),
        )
        .options(selectinload(Invitation.company))
    )
    inv = result.scalar_one_or_none()
    if not inv:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invitation link is invalid, expired, or already used",
        )

    return {
        "email": inv.invited_email,
        "company_name": inv.company.name,
        "role_slug": inv.role_slug,
    }


@router.post("/accept/{token}")
async def accept_invitation(
    token: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Authenticate endpoint to accept and join the company"""
    result = await db.execute(
        select(Invitation).where(
            Invitation.token == token,
            Invitation.status == InvitationStatus.pending,
            Invitation.expires_at > datetime.utcnow(),
        )
    )
    inv = result.scalar_one_or_none()
    if not inv:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invitation link is invalid, expired, or already used",
        )

    if current_user.email != inv.invited_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This invitation was sent to a different email address",
        )

    # Accept the invitation
    inv.status = InvitationStatus.accepted
    inv.accepted_at = datetime.utcnow()

    # Link user to the company
    current_user.company_id = inv.company_id

    # Assign role to user
    if inv.role_slug:
        await assign_role_to_user(
            db=db,
            user_id=current_user.id,
            role_slug=inv.role_slug,
        )

    await db.commit()

    # Notify the inviter that their invitation was accepted. Best-effort:
    # the invitation itself is already accepted and committed above, so a
    # notification failure here must not roll that back or fail the request.
    try:
        await trigger_in_app_notification(
            db=db,
            user_id=inv.invited_by,
            notification_type=NotificationType.invitation_accepted,
            title="Invitation accepted",
            message=f"{current_user.email} accepted your invitation and joined the company.",
            metadata={"invitation_id": inv.id, "accepted_user_id": current_user.id},
        )
    except Exception:
        pass

    return {"message": "Invitation accepted successfully. You have joined the company."}