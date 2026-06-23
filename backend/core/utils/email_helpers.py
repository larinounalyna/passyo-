"""Helper to attach dev verification code when SMTP is unavailable."""
from typing import Any, Optional

from core.config import settings


def with_dev_verification_code(
    response: dict[str, Any],
    code: str,
    email_sent: bool,
) -> dict[str, Any]:
    """In development, expose OTP when email could not be delivered via SMTP."""
    if not email_sent:
        response["email_sent"] = False
        if settings.is_development:
            response["dev_verification_code"] = code
            response["message"] = (
                response.get("message", "")
                + " (SMTP not configured — use the dev code shown on screen or in the server console.)"
            ).strip()
    else:
        response["email_sent"] = True
    return response
