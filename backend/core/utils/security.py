"""utils/security.py — JWT, bcrypt, token generation utilities"""
import secrets
import hashlib
import random
import string
import uuid
from datetime import datetime, timedelta
from typing import Optional, Any

from jose import jwt, JWTError
from passlib.context import CryptContext

from core.config import settings

# ─── Password hashing ──────────────────────────────────────────────────────
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto", bcrypt__rounds=12)


def hash_password(plain: str) -> str:
    return pwd_context.hash(plain)


def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)


# ─── JWT ───────────────────────────────────────────────────────────────────
def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    payload = data.copy()
    expire = datetime.utcnow() + (
        expires_delta or timedelta(minutes=settings.access_token_expire_minutes)
    )
    # jti ensures uniqueness even if two tokens are minted within the same
    # second for the same user (otherwise identical payloads would hash to
    # the same refresh_tokens.token_hash and violate the unique constraint).
    payload.update({"exp": expire, "iat": datetime.utcnow(), "type": "access", "jti": uuid.uuid4().hex})
    return jwt.encode(payload, settings.secret_key, algorithm=settings.algorithm)


def create_refresh_token(data: dict) -> str:
    payload = data.copy()
    expire = datetime.utcnow() + timedelta(days=settings.refresh_token_expire_days)
    payload.update({"exp": expire, "iat": datetime.utcnow(), "type": "refresh", "jti": uuid.uuid4().hex})
    return jwt.encode(payload, settings.secret_key, algorithm=settings.algorithm)


def decode_token(token: str) -> Optional[dict]:
    try:
        return jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
    except JWTError:
        return None


# ─── Refresh token storage ─────────────────────────────────────────────────
def hash_token(token: str) -> str:
    """Store only the hash of refresh tokens for security"""
    return hashlib.sha256(token.encode()).hexdigest()


# ─── OTP / verification codes ──────────────────────────────────────────────
def generate_otp(length: int = 6) -> str:
    return "".join(secrets.choice(string.digits) for _ in range(length))


def generate_secure_token(length: int = 32) -> str:
    return secrets.token_urlsafe(length)
