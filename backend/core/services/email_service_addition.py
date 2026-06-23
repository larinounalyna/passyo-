# ADD THIS FUNCTION to your existing email_service.py
# Place it alongside the other send_* functions

from core.config import settings

# ── Project-Team Invitation ──────────────────────────────────────────────────

def send_project_team_invitation_email(
    to_email: str,
    chef_name: str,
    team_name: str,
    project_name: str,
    invitation_id: str,
) -> None:
    """
    Notify a team chef that their team has been invited to a project.
    The chef can accept or decline via the link in the email.
    """
    accept_url = f"{settings.frontend_url}/teams/invitations/{invitation_id}/accept"
    decline_url = f"{settings.frontend_url}/teams/invitations/{invitation_id}/decline"

    subject = f"Your team '{team_name}' has been invited to a project"

    html_body = _base_template(
        title="Project Invitation",
        content=f"""
        <p>Hi {chef_name},</p>
        <p>
            Your team <strong>{team_name}</strong> has been invited to join the project
            <strong>{project_name}</strong> on Passyo.
        </p>
        <p>As the team chef, you can accept or decline this invitation:</p>
        <div style="margin: 24px 0; text-align: center;">
            <a href="{accept_url}"
               style="background-color:#22c55e;color:#fff;padding:12px 28px;
                      border-radius:6px;text-decoration:none;font-weight:600;
                      margin-right:12px;">
                ✅ Accept Invitation
            </a>
            <a href="{decline_url}"
               style="background-color:#ef4444;color:#fff;padding:12px 28px;
                      border-radius:6px;text-decoration:none;font-weight:600;">
                ❌ Decline
            </a>
        </div>
        <p style="color:#6b7280;font-size:13px;">
            If you did not expect this invitation, you can safely ignore this email.
        </p>
        """,
    )

    send_email(to=to_email, subject=subject, html_body=html_body)
