# Passyo — Construction Management Platform

Full-stack construction management platform with company and professional account types, project suivi (planning, tasks, avenants, situations), team collaboration, cost estimation, AI chatbot, and subscription billing.

## Architecture Overview

```
┌─────────────────┐     ┌──────────────────────┐     ┌─────────────────────────┐
│  Next.js 15     │────▶│  Passyo Core API     │────▶│  MySQL / MariaDB        │
│  Frontend :3000 │     │  FastAPI :8000       │     │  Database: passyo       │
└────────┬────────┘     └──────────┬───────────┘     └─────────────────────────┘
         │                         │
         │              ┌──────────▼───────────┐
         └─────────────▶│  Smart Estimator API │
                        │  FastAPI :8002       │
                        └──────────────────────┘
```

| Service | Port | Prefix | Purpose |
|---------|------|--------|---------|
| Frontend | 3000 | — | React UI, auth, dashboard, projects |
| Core Backend | 8000 | `/api/v1` | Auth, RBAC, projects, teams, chatbot |
| Smart Estimator | 8002 | `/api/v2` | BIM/PDF upload, cost estimation |

## Quick Start

### 1. Database (phpMyAdmin / MySQL)

Create database `passyo` in phpMyAdmin, then import the schema:

```bash
mysql -u root -p passyo < backend/core/passyo_schema.sql
```

Or let SQLAlchemy auto-create tables on first startup (development).

### 2. Core Backend

```bash
cd backend/core
pip install -r requirements.txt
copy .env.example .env         # Edit DATABASE_URL, SECRET_KEY, mail settings

# Option A (recommended from backend/core):
python run_server.py

# Option B (from backend/ parent folder):
cd ..
uvicorn core.main:app --reload --port 8000
```

> **Note:** Do not run `uvicorn core.main:app` from inside `backend/core` — Python won't find the `core` package. Use `python run_server.py` instead.

**MySQL connection example** (`.env`):

```env
DATABASE_URL=mysql+aiomysql://root:YOUR_PASSWORD@localhost:3306/passyo
SECRET_KEY=your-32-char-minimum-secret-key-here
FRONTEND_URL=http://localhost:3000
HF_TOKEN=your_huggingface_token
HF_SPACE_ID=lyyyyyyyyyyyynnnnnn/patio
```

### 3. Smart Estimator (optional, for calculator)

```bash
cd backend/smart-estimator
pip install -r requirements.txt
python run_api.py              # Runs on port 8002
```

### 4. Frontend

```bash
cd frontend
npm install
copy .env.example .env.local
npm run dev
```

Open [http://localhost:3000/auth/login](http://localhost:3000/auth/login)

---

## User Types

### Company Account
- Creates/manages projects and teams
- Invites professionals
- Manages subscriptions (Individual / Team plans)
- Dashboard with company-wide analytics

**Registration fields:** company name, registration number, industry, size, company email, account email, password.

### Professional Account
- Independent specialist (architect, engineer, PM, etc.)
- Can join projects via company invitation or direct assignment
- Settings show profession profile stored in `professionals` table

**Registration fields:** first name, last name, profession, phone (optional), email, password.

---

## Authentication Flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant A as Auth API
    participant D as Database
    participant E as Email

    U->>F: Choose Company or Professional
    U->>F: Sign Up form
    F->>A: POST /auth/register/{type}
    A->>D: Create user + profile (bcrypt hash)
    A->>D: Store OTP in email_verifications
    A->>E: Send 6-digit code
    U->>F: Enter verification code
    F->>A: POST /auth/verify-email
    A->>D: Activate user, issue JWT + refresh token

    U->>F: Sign In (select account type)
    F->>A: POST /auth/login {email, password, account_type}
    A->>D: Validate type + bcrypt password
    A->>F: access_token (15min) + refresh_token (7d)
    F->>A: GET /auth/me (Bearer token)
```

**Security:** bcrypt password hashing, JWT access tokens, hashed refresh tokens in DB, rate limiting on auth endpoints, RBAC on all protected routes.

---

## Role Hierarchy

```
Superadmin (global)
└── Company Admin (company-wide)
    └── Team Lead
        └── Project Manager / Project Chef (project-scoped)
            └── Site Manager
                └── Safety Officer
                    └── Professional (baseline)
```

| Role | Key Permissions |
|------|-----------------|
| **Company Admin** | All company settings, create/delete projects, manage teams, financial data |
| **Team Lead** | Manage teams, create projects, approve reports |
| **Project Manager (Chef)** | Full project control, edit resources, approve avenants, edit today's report |
| **Site Manager** | Tasks, daily reports, view project |
| **Safety Officer** | View project, view tasks |
| **Professional** | View/create/edit assigned tasks |

Permissions are stored in `permissions` / `role_permissions` and checked via `rbac_service.check_user_permission()`.

---

## Entity Relationship Diagram

```mermaid
erDiagram
    users ||--o| companies : "owns"
    users ||--o| professionals : "has profile"
    users ||--o{ refresh_tokens : has
    users ||--o{ email_verifications : has
    users ||--o{ user_roles : has
    users ||--o{ notifications : receives
    users ||--o{ chat_sessions : owns

    companies ||--o{ projects : owns
    companies ||--o{ teams : owns
    companies ||--o{ subscriptions : has
    companies ||--o{ invitations : sends

    projects ||--o{ project_members : has
    projects ||--o{ tasks : contains
    projects ||--o{ avenants : has
    projects ||--o{ attachments : has
    projects ||--o{ situations : has
    projects ||--o{ resources : has
    projects ||--o{ reports : has
    projects ||--o{ calendar_events : has
    projects ||--o{ deadline_flags : has

    teams ||--o{ team_members : has
    teams ||--o{ team_projects : assigned
    teams ||--o{ project_team_invitations : receives

    roles ||--o{ role_permissions : has
    permissions ||--o{ role_permissions : in
    roles ||--o{ user_roles : assigned

    chat_sessions ||--o{ chat_messages : contains
```

---

## Database Schema (Tables)

| Table | Purpose |
|-------|---------|
| `users` | Auth credentials, account_type (company/professional), bcrypt hash |
| `companies` | Company profile linked to owner user |
| `professionals` | Professional profile (name, profession, phone) |
| `email_verifications` | OTP codes for email verification |
| `refresh_tokens` | Hashed refresh token store |
| `roles` / `permissions` / `role_permissions` / `user_roles` | RBAC |
| `projects` | Project metadata, budget, dates, progress, project_chef_id |
| `project_members` | Users assigned to projects |
| `teams` | Teams with unique `username` for lookup |
| `team_members` | Team membership with role (admin, member) |
| `team_projects` | Team ↔ project assignment |
| `project_team_invitations` | Team chef accepts project invite |
| `tasks` | Tasks with category (gros_oeuvre, etc.), team_id, status |
| `avenants` | Contract amendments |
| `attachments` | Technical attachments |
| `situations` | Billing situations |
| `resources` | Project resources (chef-only edit) |
| `reports` | Daily reports with report_date + editable content |
| `calendar_events` | Calendar / planning events |
| `deadline_flags` | Deadline risk warnings |
| `subscriptions` | Company subscription plans |
| `invitations` | Company → professional email invites |
| `notifications` | In-app notifications |
| `audit_logs` | Security audit trail |
| `chat_sessions` / `chat_messages` | AI chatbot history |
| `project_files` | Uploaded BIM/PDF/CSV/IFC files per project |

Full SQL: [`backend/core/passyo_schema.sql`](backend/core/passyo_schema.sql)

---

## API Architecture

- **Style:** REST JSON over HTTPS
- **Version:** `/api/v1`
- **Auth:** `Authorization: Bearer <access_token>`
- **Docs:** Swagger at `http://localhost:8000/docs`
- **Detailed reference:** [`docs/API.md`](docs/API.md)

### Main Route Groups

| Prefix | Description |
|--------|-------------|
| `/auth` | Register, login, verify, refresh, password reset |
| `/users` | Profile, company members directory |
| `/companies` | Company profile CRUD |
| `/projects` | Projects + tasks, suivi, reports, flags |
| `/teams` | Team CRUD, members, project assignment |
| `/invitations` | Company professional invitations |
| `/subscriptions` | Plans, upgrade, cancel |
| `/notifications` | In-app notification feed |
| `/chatbot` | Chat sessions + RAG messages |
| `/dashboard` | Analytics with project filter |
| `/roles` | RBAC role assignment |
| `/audit` | Audit log queries |

---

## Project Suivi Workflow

1. **Create project** → assign teams by `username`
2. **Upload file** (IFC/XLSX/PDF/CSV) → Smart Estimator parses → overview (price, duration)
3. **Tasks generated** from file (gros oeuvre categories) → editable in Planning
4. **Calendar + Kanban** reflect task dates and status
5. **Team chefs** update task status (todo → in_progress → done)
6. **Project status** derived from aggregate task progress
7. **Avenants** → notification to project chef
8. **Daily reports** auto-generated from task changes; chef can edit today's report only
9. **Deadline flags** when progress is slow near end date

---

## Subscriptions

| Plan | Seats | Price/mo | Features |
|------|-------|----------|----------|
| Free | 1 | $0 | 2 projects max |
| Individual | 1 | $19 | Full features, 1 user |
| Team | 5 | $49 | Shared workspace, AI chatbot |
| Enterprise | 999 | $199 | Unlimited seats, SLA |

Manage via `/subscriptions/plans`, `/subscriptions/me`, `/subscriptions/upgrade`.

---

## Environment Variables

### Frontend (`frontend/.env.local`)

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api/v1
NEXT_PUBLIC_ESTIMATOR_URL=http://127.0.0.1:8002
BACKEND_URL=http://127.0.0.1:8000
ESTIMATOR_URL=http://127.0.0.1:8002
```

### Backend (`backend/core/.env`)

See [`backend/core/.env.example`](backend/core/.env.example)

---

## Development Notes

- Passwords are hashed with **bcrypt** on the backend only — never store plaintext
- Login validates **both** email/password **and** selected account type
- Chatbot connects to HuggingFace Space RAG when `HF_TOKEN` is set
- Calculator proxies to local estimator via Next.js rewrites (`/estimator/*`)

## License

Proprietary — Passyo Construction Management Platform
#   p a s s y o -  
 