"""services/email_service.py — Email sending via Resend API with dev fallback"""
import logging
from typing import Optional

from core.config import settings

logger = logging.getLogger(__name__)


async def send_email(to: str, subject: str, html: str, *, dev_code: Optional[str] = None) -> bool:
    resend_key = getattr(settings, "resend_api_key", None) or ""
    if not resend_key.strip():
        _log_dev_code(to, subject, code=dev_code)
        return False

    try:
        import resend
        resend.api_key = resend_key.strip()
        resend.Emails.send({
            "from": "Passyo <onboarding@resend.dev>",
            "to": [to],
            "subject": subject,
            "html": html,
        })
        logger.info("Email sent to %s: %s", to, subject)
        return True
    except Exception as exc:
        logger.error("Failed to send email to %s: %s", to, exc)
        _log_dev_code(to, subject, code=dev_code, extra=f"  Resend error: {exc}")
        return False


def _log_dev_code(to: str, subject: str, code: Optional[str] = None, extra: str = "") -> None:
    banner = "=" * 60
    logger.warning(
        "\n%s\n  PASSYO DEV EMAIL\n  To: %s\n  Subject: %s\n%s%s\n%s",
        banner, to, subject,
        f"  Code: {code}\n" if code else "",
        extra, banner,
    )
    print(
        f"\n{banner}\n  PASSYO DEV EMAIL\n  To: {to}\n  Subject: {subject}\n"
        + (f"  Code: {code}\n" if code else "")
        + f"{banner}\n", flush=True,
    )

def is_mail_configured() -> bool:
    """Always True when Resend key is present."""
    resend_key = getattr(settings, "resend_api_key", None) or ""
    return bool(resend_key.strip())

def _base_template(title: str, content: str) -> str:
    return f"""
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #0f172a; margin: 0; padding: 40px 20px; }}
    .card {{ background: #1e293b; border-radius: 16px; max-width: 560px; margin: 0 auto; padding: 40px; border: 1px solid #334155; }}
    .logo-name {{ color: #f8fafc; font-size: 20px; font-weight: 700; }}
    h1 {{ color: #f8fafc; font-size: 22px; font-weight: 700; margin: 0 0 12px; }}
    p {{ color: #94a3b8; font-size: 15px; line-height: 1.6; margin: 0 0 16px; }}
    .code-box {{ background: #0f172a; border: 2px solid #14b8a6; border-radius: 12px; padding: 24px; text-align: center; margin: 24px 0; }}
    .code {{ color: #2dd4bf; font-size: 36px; font-weight: 800; letter-spacing: 8px; }}
    .btn {{ display: inline-block; background: #0f766e; color: #fff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; font-size: 15px; margin: 16px 0; }}
    .footer {{ color: #475569; font-size: 13px; margin-top: 32px; padding-top: 24px; border-top: 1px solid #334155; }}
  </style>
</head>
<body>
  <div class="card">
    <div class="logo"><span class="logo-name">Passyo</span></div>
    <h1>{title}</h1>
    {content}
    <div class="footer"><p>© 2025 Passyo. If you didn't request this, ignore this email.</p></div>
  </div>
</body>
</html>
"""


async def send_verification_email(email: str, code: str, first_name: str = "") -> bool:
    name_greeting = f"Hi {first_name}," if first_name else "Hi there,"
    content = f"""
    <p>{name_greeting}</p>
    <p>Welcome to Passyo! Verify your email with the code below:</p>
    <div class="code-box"><div class="code">{code}</div></div>
    <p>This code expires in <strong>15 minutes</strong>.</p>
    """
    return await send_email(email, "Verify your Passyo account", _base_template("Verify your email address", content), dev_code=code)


async def send_password_reset_email(email: str, token: str) -> bool:
    reset_url = f"{settings.frontend_url}/auth/reset-password?token={token}"
    content = f"""
    <p>You requested a password reset for your Passyo account.</p>
    <p><a href="{reset_url}" class="btn">Reset Password</a></p>
    <p>Or open: {reset_url}</p>
    <p>This link expires in <strong>30 minutes</strong>.</p>
    """
    return await send_email(email, "Reset your Passyo password", _base_template("Reset your password", content), dev_code=token[:8] + "…")


async def send_invitation_email(email: str, company_name: str, token: str, inviter_name: str = "") -> bool:
    accept_url = f"{settings.frontend_url}/auth/accept-invitation?token={token}"
    from_text = f"from {inviter_name} " if inviter_name else ""
    content = f"""
    <p>You've received an invitation {from_text}to join <strong>{company_name}</strong> on Passyo.</p>
    <p><a href="{accept_url}" class="btn">Accept Invitation</a></p>
    <p>This invitation expires in <strong>7 days</strong>.</p>
    """
    return await send_email(email, f"Invitation to join {company_name} on Passyo", _base_template(f"You're invited to join {company_name}", content))


async def send_deadline_warning_email(email: str, project_name: str, days_remaining: int, progress: float, severity: str) -> bool:
    emoji = "CRITICAL" if severity == "critical" else "WARNING"
    content = f"""
    <p>Deadline alert for <strong>{project_name}</strong></p>
    <p>{days_remaining} days remaining · {progress:.0f}% complete</p>
    """
    return await send_email(email, f"{emoji}: {project_name} is behind schedule", _base_template(f"{emoji}: {project_name}", content))


async def send_avenant_notification_email(email: str, project_name: str, avenant_title: str, price_impact: float) -> bool:
    impact_str = f"+{price_impact:,.0f}" if price_impact >= 0 else f"{price_impact:,.0f}"
    content = f"""
    <p>New avenant on <strong>{project_name}</strong>: {avenant_title}</p>
    <p>Financial impact: {impact_str} DZD</p>
    """
    return await send_email(email, f"New Avenant: {project_name}", _base_template("New Contract Amendment", content))