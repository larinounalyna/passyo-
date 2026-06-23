# Passyo API Reference

Base URL: `http://localhost:8000/api/v1`

Interactive docs: `http://localhost:8000/docs`

## Authentication

All protected endpoints require header:

```
Authorization: Bearer <access_token>
```

### POST `/auth/register/company`

**Rate limit:** 5/minute

```json
{
  "email": "admin@buildco.dz",
  "password": "SecurePass1!",
  "company_name": "BuildCo SARL",
  "company_email": "contact@buildco.dz",
  "registration_number": "RC-12345",
  "industry": "Construction",
  "size": "11-50"
}
```

**Response `201`:**
```json
{ "user_id": 1, "message": "Registration successful. Please verify your email." }
```

### POST `/auth/register/professional`

```json
{
  "email": "ahmed@example.dz",
  "password": "SecurePass1!",
  "first_name": "Ahmed",
  "last_name": "Benali",
  "profession": "Civil Engineer",
  "phone": "+213555123456",
  "experience_years": 5,
  "specialization": "Structural BIM"
}
```

### POST `/auth/verify-email`

```json
{ "user_id": 1, "code": "482910" }
```

**Response:** `{ "access_token", "refresh_token", "token_type": "bearer" }`

### POST `/auth/login`

**Rate limit:** 10/minute

```json
{
  "email": "admin@buildco.dz",
  "password": "SecurePass1!",
  "account_type": "company"
}
```

`account_type`: `"company"` | `"professional"`

**Errors:**
- `401` — Invalid credentials
- `403` — Email not verified (includes `user_id` in detail)

### POST `/auth/refresh`

```json
{ "refresh_token": "..." }
```

### GET `/auth/me`

Returns full user profile with `company` or `professional_profile`.

---

## Projects

### GET `/projects/`

Lists projects for current user (company: all company projects; professional: created + member projects).

### POST `/projects/`

```json
{
  "name": "Résidence El Amel",
  "description": "12-storey residential",
  "location": "Algiers",
  "budget": 45000000,
  "start_date": "2026-01-15",
  "end_date": "2027-06-30",
  "team_usernames": ["struct-team", "gros-oeuvre"]
}
```

### GET `/projects/{id}`

### PUT `/projects/{id}`

### DELETE `/projects/{id}`

Requires creator or `delete_project` permission.

### POST `/projects/{id}/import-file`

Multipart upload: `file` (IFC, XLSX, PDF, CSV). Parses via Smart Estimator, creates tasks and overview.

### PATCH `/projects/{id}/chef`

Assign project chef (creator or current chef only).

```json
{ "user_id": 5 }
```

---

## Tasks

### GET `/projects/{id}/tasks`

Query: `?category=gros_oeuvre&team_id=2`

### POST `/projects/{id}/tasks`

```json
{
  "title": "Fondations",
  "description": "Radier general",
  "category": "gros_oeuvre",
  "team_id": 2,
  "status": "todo",
  "priority": "high",
  "start_date": "2026-02-01",
  "end_date": "2026-03-15",
  "assigned_to": 5
}
```

Team chefs can PATCH status to `in_progress` or `done`.

---

## Suivi

### Avenants

- `GET /projects/{id}/avenants`
- `POST /projects/{id}/avenants` — notifies project chef
- `DELETE /projects/{id}/avenants/{aid}`

### Attachments

- `GET /projects/{id}/attachments`
- `POST /projects/{id}/attachments`
- `PATCH /projects/{id}/attachments/{aid}/validate`

### Situations

- `GET /projects/{id}/situations`
- `POST /projects/{id}/situations`
- `PATCH /projects/{id}/situations/{sid}/approve` — requires `approve_reports`

---

## Resources

Only **project chef** may create/update/delete.

- `GET /projects/{id}/resources`
- `POST /projects/{id}/resources`
- `PUT /projects/{id}/resources/{rid}`
- `DELETE /projects/{id}/resources/{rid}`

---

## Reports

Daily reports generated from task status changes.

- `GET /projects/{id}/reports?report_date=2026-06-21`
- `POST /projects/{id}/reports/generate` — auto-build from today's task changes
- `PUT /projects/{id}/reports/{rid}` — **today only**, project chef only

Past reports are read-only.

---

## Teams

### GET `/teams/`

Returns teams where user is member or company admin.

### POST `/teams/`

```json
{
  "name": "Structural Team",
  "username": "struct-team",
  "focus": "Structural engineering",
  "department": "Engineering"
}
```

`username` must be unique within company — used when creating projects.

### POST `/teams/{id}/members`

```json
{ "user_id": 5, "role": "admin" }
```

### POST `/teams/{id}/projects`

```json
{ "project_id": 1 }
```

### POST `/teams/invitations/{token}/accept`

Team chef accepts project invitation.

---

## Invitations

### POST `/invitations/`

Company sends invite to professional email.

```json
{ "email": "engineer@example.dz", "role_slug": "professional" }
```

### GET `/invitations/pending`

Professional's pending invitations.

### POST `/invitations/{token}/accept`

---

## Subscriptions

- `GET /subscriptions/plans`
- `GET /subscriptions/me`
- `POST /subscriptions/upgrade` — `{ "plan": "team", "seats": 5 }`
- `POST /subscriptions/cancel`

---

## Dashboard

### GET `/dashboard/`

Query: `?project_ids=1,2,3`

```json
{
  "total_projects": 12,
  "active_projects": 8,
  "team_members": 24,
  "budget_total": 120000000,
  "budget_used": 45000000,
  "estimation_count": 5,
  "projects_at_risk": 2
}
```

---

## Chatbot

- `GET /chatbot/sessions`
- `POST /chatbot/sessions` — `{ "title": "Budget question" }`
- `POST /chatbot/sessions/{id}/message` — `{ "content": "..." }`
- `DELETE /chatbot/sessions/{id}`

Uses HuggingFace RAG when configured; falls back to domain mock.

---

## Notifications

- `GET /notifications/`
- `PATCH /notifications/{id}/read`
- `POST /notifications/read-all`

Types: `avenant_created`, `invitation_received`, `project_assigned`, `deadline_warning`, `deadline_critical`, `team_invitation`

---

## Validation Rules

| Field | Rule |
|-------|------|
| password | min 8 characters |
| email | valid email format |
| account_type | `company` or `professional` |
| profession | enum from ProfessionType |
| team username | 3-50 chars, alphanumeric + hyphens |
| OTP code | 6 digits, expires 15 minutes |

---

## Error Format

```json
{ "detail": "Human readable message" }
```

Or for validation:

```json
{
  "detail": [
    { "loc": ["body", "email"], "msg": "field required", "type": "value_error" }
  ]
}
```

HTTP codes: `400` validation, `401` auth, `403` forbidden, `404` not found, `429` rate limit.
