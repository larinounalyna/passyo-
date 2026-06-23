"""schemas/auth.py — Authentication request and response schemas"""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, Field

from core.models.user import AccountType
from core.models.company import CompanySize, ProfessionType


class CompanyRegister(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8)
    company_name: str
    company_email: EmailStr
    registration_number: Optional[str] = None
    industry: Optional[str] = None
    size: Optional[CompanySize] = None


class ProfessionalRegister(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8)
    first_name: str
    last_name: str
    profession: ProfessionType
    phone: Optional[str] = None
    experience_years: Optional[int] = None
    specialization: Optional[str] = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str
    account_type: AccountType


class EmailVerifyRequest(BaseModel):
    user_id: int
    code: str


class ResendVerifyRequest(BaseModel):
    email: EmailStr


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str = Field(..., min_length=8)


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class RefreshTokenRequest(BaseModel):
    refresh_token: str


class ProfileUpdate(BaseModel):
    avatar_url: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    profession: Optional[ProfessionType] = None
    phone: Optional[str] = None
    bio: Optional[str] = None
    location: Optional[str] = None
    company_name: Optional[str] = None
    company_phone: Optional[str] = None
    industry: Optional[str] = None


# ─── Response Profiles ───────────────────────────────────────────────────────

class CompanyOut(BaseModel):
    id: int
    name: str
    registration_number: Optional[str] = None
    industry: Optional[str] = None
    size: Optional[CompanySize] = None
    email: EmailStr
    phone: Optional[str] = None
    address: Optional[str] = None
    website: Optional[str] = None
    logo_url: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class ProfessionalOut(BaseModel):
    id: int
    first_name: str
    last_name: str
    profession: ProfessionType
    experience_years: Optional[int] = None
    specialization: Optional[str] = None
    bio: Optional[str] = None
    phone: Optional[str] = None
    location: Optional[str] = None
    linkedin_url: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class UserOut(BaseModel):
    id: int
    email: EmailStr
    account_type: AccountType
    is_active: bool
    is_verified: bool
    is_superadmin: bool
    company_id: Optional[int] = None
    avatar_url: Optional[str] = None
    created_at: datetime
    company: Optional[CompanyOut] = None
    professional_profile: Optional[ProfessionalOut] = None

    class Config:
        from_attributes = True
