"""routers/auth.py — Authentication endpoints"""
from datetime import datetime, timedelta
from typing import Dict, Any, Optional
from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks, Request
from sqlalchemy import update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from jose import jwt, JWTError

from core.database import get_db
from core.models.user import User, AccountType, EmailVerification, RefreshToken
from core.models.company import Company, Professional
from core.schemas.auth import (
    CompanyRegister,
    ProfessionalRegister,
    LoginRequest,
    EmailVerifyRequest,
    ResendVerifyRequest,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    TokenResponse,
    RefreshTokenRequest,
    UserOut,
)
from core.utils.security import (
    hash_password,
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_token,
    generate_otp,
)
from core.utils.dependencies import get_current_user
from core.services.email_service import send_verification_email, send_password_reset_email, is_mail_configured
from core.utils.email_helpers import with_dev_verification_code
from core.services.rbac_service import assign_role_to_user
from core.utils.limiter import limiter
from core.config import settings

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.get("/mail-status")
async def mail_status():
    """Debug endpoint — check whether SMTP is configured."""
    return {
        "configured": is_mail_configured(),
        "server": settings.mail_server,
        "from": settings.mail_from,
        "hint": (
            "Set MAIL_USERNAME, MAIL_PASSWORD, MAIL_SERVER in backend/core/.env. "
            "For Gmail use an App Password: https://myaccount.google.com/apppasswords"
        ),
    }


@router.get("/debug/check-email/{email}")
async def check_email_exists(email: str, db: AsyncSession = Depends(get_db)):
    """Debug endpoint — check if an email exists in database (for troubleshooting)."""
    result = await db.execute(
        select(User).where(User.email == email.lower())
    )
    user = result.scalar_one_or_none()
    
    if not user:
        return {"found": False, "message": f"Email '{email}' not found in database"}
    
    return {
        "found": True,
        "email": user.email,
        "account_type": user.account_type.value,
        "is_verified": user.is_verified,
        "is_active": user.is_active,
        "created_at": user.created_at.isoformat() if user.created_at else None,
    }


@router.post("/register/company", status_code=status.HTTP_201_CREATED)
@limiter.limit("5/minute")
async def register_company(
    payload: CompanyRegister,
    request: Request,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
):
    # Normalize emails to lowercase
    normalized_user_email = payload.email.lower()
    normalized_company_email = payload.company_email.lower()
    
    # Check email duplication
    result = await db.execute(select(User).where(User.email == normalized_user_email))
    db_user = result.scalar_one_or_none()
    # allow re-register if not verified
    if db_user and db_user.is_verified:
        raise HTTPException(400, "Email already registered")

    # Check company email duplication
    result = await db.execute(select(Company).where(Company.email == normalized_company_email))
    if result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Company email already registered",
        )

    # 1. Create company
    db_company = Company(
        name=payload.company_name,
        email=normalized_company_email,
        registration_number=payload.registration_number,
        industry=payload.industry,
        size=payload.size,
    )
    db.add(db_company)
    await db.flush()

    # 2. Create user
    db_user = User(
        email=normalized_user_email,
        hashed_password=hash_password(payload.password),
        account_type=AccountType.company,
        company_id=db_company.id,
        is_active=False,
        is_verified=False,
    )
    db.add(db_user)
    await db.flush()

    # 3. Associate owner to company
    db_company.owner_user_id = db_user.id

    # 4. Generate verification code
    code = generate_otp(6)
    db_verification = EmailVerification(
        user_id=db_user.id,
        code=code,
        expires_at=datetime.utcnow() + timedelta(minutes=15),
    )
    db.add(db_verification)

    # 5. Auto-assign the company_admin role to the company owner. Without
    # this, RBAC enforcement would have no one holding any role at all —
    # every company would register and immediately be locked out of the
    # permission-gated actions reserved for company_admin.
    await assign_role_to_user(
        db=db,
        user_id=db_user.id,
        role_slug="company_admin",
        assigned_by=db_user.id,
    )

    await db.commit()

    email_sent = await send_verification_email(
        email=db_user.email,
        code=code,
        first_name=db_company.name,
    )

    return with_dev_verification_code(
        {
            "user_id": db_user.id,
            "message": "Registration successful. Please verify your email.",
        },
        code=code,
        email_sent=email_sent,
    )


@router.post("/register/professional", status_code=status.HTTP_201_CREATED)
@limiter.limit("5/minute")
async def register_professional(
    payload: ProfessionalRegister,
    request: Request,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
):
    # Normalize email to lowercase
    normalized_email = payload.email.lower()
    
    # Check email duplication
    result = await db.execute(select(User).where(User.email == normalized_email))
    if result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )

    # 1. Create user
    db_user = User(
        email=normalized_email,
        hashed_password=hash_password(payload.password),
        account_type=AccountType.professional,
        is_active=False,
        is_verified=False,
    )
    db.add(db_user)
    await db.flush()

    # 2. Create professional profile
    db_prof = Professional(
        user_id=db_user.id,
        first_name=payload.first_name,
        last_name=payload.last_name,
        profession=payload.profession,
        phone=payload.phone,
        experience_years=payload.experience_years,
        specialization=payload.specialization,
    )
    db.add(db_prof)

    # 3. Generate verification code
    code = generate_otp(6)
    db_verification = EmailVerification(
        user_id=db_user.id,
        code=code,
        expires_at=datetime.utcnow() + timedelta(minutes=15),
    )
    db.add(db_verification)

    # 4. Auto-assign the baseline "professional" role.
    await assign_role_to_user(
        db=db,
        user_id=db_user.id,
        role_slug="professional",
        assigned_by=db_user.id,
    )

    await db.commit()

    email_sent = await send_verification_email(
        email=db_user.email,
        code=code,
        first_name=db_prof.first_name,
    )

    return with_dev_verification_code(
        {
            "user_id": db_user.id,
            "message": "Registration successful. Please verify your email.",
        },
        code=code,
        email_sent=email_sent,
    )


@router.post("/verify-email", response_model=TokenResponse)
async def verify_email(payload: EmailVerifyRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(EmailVerification)
        .where(
            EmailVerification.user_id == payload.user_id,
            EmailVerification.code == payload.code,
            EmailVerification.used == False,
            EmailVerification.expires_at > datetime.utcnow(),
        )
    )
    db_verification = result.scalar_one_or_none()
    if not db_verification:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired verification code",
        )

    # Mark code as used
    db_verification.used = True

    # Activate and verify user
    result = await db.execute(select(User).where(User.id == payload.user_id))
    db_user = result.scalar_one_or_none()
    if not db_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    db_user.is_verified = True
    db_user.is_active = True

    # Generate tokens
    access_token = create_access_token(data={"sub": str(db_user.id)})
    refresh_token = create_refresh_token(data={"sub": str(db_user.id)})

    # Save refresh token hash
    db_refresh = RefreshToken(
        user_id=db_user.id,
        token_hash=hash_token(refresh_token),
        expires_at=datetime.utcnow() + timedelta(days=settings.refresh_token_expire_days),
    )
    db.add(db_refresh)

    await db.commit()

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
    }


@router.post("/login", response_model=TokenResponse)
@limiter.limit("10/minute")
async def login(
    payload: LoginRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    # Normalize email to lowercase for case-insensitive comparison
    normalized_email = payload.email.lower()
    
    # First check if email exists at all
    result_email = await db.execute(
        select(User).where(User.email == normalized_email)
    )
    user_by_email = result_email.scalar_one_or_none()
    
    # Then check with correct account_type
    result = await db.execute(
        select(User).where(
            User.email == normalized_email,
            User.account_type == payload.account_type,
        )
    )
    db_user = result.scalar_one_or_none()

    # Provide specific error messages for debugging
    if not user_by_email:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Email not found in our system. Please check your email address.",
        )
    
    if user_by_email and not db_user:
        # Email exists but account_type doesn't match
        correct_type = user_by_email.account_type.value
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"This email is registered as a {correct_type.capitalize()} account. Please login as {correct_type.capitalize()}.",
        )
    
    if not verify_password(payload.password, db_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid password. Please check your password and try again.",
        )

    if not db_user.is_verified:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "message": "Email not verified",
                "user_id": db_user.id,
            },
        )

    # Generate tokens
    access_token = create_access_token(data={"sub": str(db_user.id)})
    refresh_token = create_refresh_token(data={"sub": str(db_user.id)})

    # Save refresh token hash
    db_refresh = RefreshToken(
        user_id=db_user.id,
        token_hash=hash_token(refresh_token),
        expires_at=datetime.utcnow() + timedelta(days=settings.refresh_token_expire_days),
    )
    db.add(db_refresh)

    await db.commit()

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
    }


@router.post("/resend-verification")
@limiter.limit("3/minute")
async def resend_verification(
    payload: ResendVerifyRequest,
    request: Request,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
):
    # Normalize email to lowercase
    normalized_email = payload.email.lower()
    
    result = await db.execute(
        select(User)
        .where(User.email == normalized_email)
        .options(selectinload(User.company), selectinload(User.professional_profile))
    )
    db_user = result.scalar_one_or_none()

    # Silent success for non-existent users to prevent email harvesting
    if not db_user:
        return {"message": "If the email is registered, a new code has been sent."}

    if db_user.is_verified:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email is already verified",
        )

    # Deactivate existing unused codes
    await db.execute(
        update(EmailVerification)
        .where(EmailVerification.user_id == db_user.id, EmailVerification.used == False)
        .values(used=True)
    )
    # Generate new OTP
    code = generate_otp(6)
    db_verification = EmailVerification(
        user_id=db_user.id,
        code=code,
        expires_at=datetime.utcnow() + timedelta(minutes=15),
    )
    db.add(db_verification)
    await db.commit()

    first_name = ""
    if db_user.account_type == AccountType.company and db_user.company:
        first_name = db_user.company.name
    elif db_user.account_type == AccountType.professional and db_user.professional_profile:
        first_name = db_user.professional_profile.first_name

    email_sent = await send_verification_email(
        email=db_user.email,
        code=code,
        first_name=first_name,
    )

    return with_dev_verification_code(
        {"message": "Verification code resent successfully."},
        code=code,
        email_sent=email_sent,
    )


@router.post("/refresh", response_model=TokenResponse)
async def refresh(payload: RefreshTokenRequest, db: AsyncSession = Depends(get_db)):
    payload_data = decode_token(payload.refresh_token)
    if not payload_data or payload_data.get("type") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token",
        )

    user_id = payload_data.get("sub")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token",
        )

    token_hash = hash_token(payload.refresh_token)
    result = await db.execute(
        select(RefreshToken).where(
            RefreshToken.token_hash == token_hash,
            RefreshToken.revoked == False,
            RefreshToken.expires_at > datetime.utcnow(),
        )
    )
    db_refresh = result.scalar_one_or_none()
    if not db_refresh:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token",
        )

    # Revoke old refresh token
    db_refresh.revoked = True

    # Generate new pair
    new_access = create_access_token(data={"sub": str(user_id)})
    new_refresh = create_refresh_token(data={"sub": str(user_id)})

    # Save new refresh token hash
    new_db_refresh = RefreshToken(
        user_id=int(user_id),
        token_hash=hash_token(new_refresh),
        expires_at=datetime.utcnow() + timedelta(days=settings.refresh_token_expire_days),
    )
    db.add(new_db_refresh)

    await db.commit()

    return {
        "access_token": new_access,
        "refresh_token": new_refresh,
        "token_type": "bearer",
    }


@router.post("/logout")
async def logout(payload: RefreshTokenRequest, db: AsyncSession = Depends(get_db)):
    token_hash = hash_token(payload.refresh_token)
    result = await db.execute(
        select(RefreshToken).where(RefreshToken.token_hash == token_hash)
    )
    db_refresh = result.scalar_one_or_none()
    if db_refresh:
        db_refresh.revoked = True
        await db.commit()
    return {"message": "Logged out successfully"}


@router.post("/forgot-password")
@limiter.limit("3/minute")
async def forgot_password(
    payload: ForgotPasswordRequest,
    request: Request,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(User).where(User.email == payload.email))
    db_user = result.scalar_one_or_none()

    # Silent success to prevent account enumeration
    if not db_user:
        return {"message": "If the email is registered, a reset link has been sent."}

    # Generate statelessly verifiable password reset token (valid for 30 minutes)
    reset_payload = {
        "sub": str(db_user.id),
        "type": "reset",
        "exp": datetime.utcnow() + timedelta(minutes=30),
    }
    reset_token = jwt.encode(reset_payload, settings.secret_key, algorithm=settings.algorithm)

    await send_password_reset_email(email=db_user.email, token=reset_token)

    return {"message": "If the email is registered, a reset link has been sent."}


@router.post("/reset-password")
async def reset_password(payload: ResetPasswordRequest, db: AsyncSession = Depends(get_db)):
    try:
        decoded = jwt.decode(payload.token, settings.secret_key, algorithms=[settings.algorithm])
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset token",
        )

    if decoded.get("type") != "reset":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset token",
        )

    user_id = decoded.get("sub")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset token",
        )

    result = await db.execute(select(User).where(User.id == int(user_id)))
    db_user = result.scalar_one_or_none()
    if not db_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    db_user.hashed_password = hash_password(payload.new_password)
    await db.commit()

    return {"message": "Password reset successfully"}


@router.get("/me", response_model=UserOut)
async def get_me(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Eagerly load relationships to prevent lazy loading errors in async session
    result = await db.execute(
        select(User)
        .where(User.id == current_user.id)
        .options(selectinload(User.company), selectinload(User.professional_profile))
    )
    user_full = result.scalar_one()
    return user_full
