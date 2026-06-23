"""services/email_service.py — additions for team member invitation email"""
# This file adds send_team_member_invitation_email to the existing email_service.
# Copy this function into backend/core/services/email_service.py


async def send_team_member_invitation_email(
    email: str,
    team_name: str,
    inviter_name: str,
    token: str,
    frontend_url: str,
    role: str = "",
) -> bool:
    """Send an email invitation to join a team."""
    from core.services.email_service import _base_template, send_email

    accept_url = f"{frontend_url}/teams/accept-invite?token={token}"
    role_text = f" as <strong>{role}</strong>" if role else ""
    from_text = f" from {inviter_name}" if inviter_name else ""

    content = f"""
    <p>You've received an invitation{from_text} to join team <strong>{team_name}</strong>{role_text} on Passyo.</p>
    <p><a href="{accept_url}" class="btn">Accept Invitation</a></p>
    <p>Or open: {accept_url}</p>
    <p>This invitation expires in <strong>7 days</strong>.</p>
    """
    html = _base_template(f"You're invited to join {team_name}", content)
    return await send_email(
        email,
        f"Invitation to join team {team_name} on Passyo",
        html,
    )
