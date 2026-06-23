# Passyo — Construction Management Platform

> A full-stack platform for managing construction projects — built for companies and independent professionals. Covers project planning, task tracking, contract amendments (avenants), billing situations, team collaboration, cost estimation via AI, and an integrated RAG chatbot.

---

## Table of Contents

- [Architecture](#architecture)
- [Services](#services)
- [Quick Start](#quick-start)
- [User Types](#user-types)
- [Authentication Flow](#authentication-flow)
- [Role Hierarchy & Permissions](#role-hierarchy--permissions)
- [Database Schema](#database-schema)
- [API Reference](#api-reference)
- [Project Suivi Workflow](#project-suivi-workflow)
- [Subscription Plans](#subscription-plans)
- [Environment Variables](#environment-variables)
- [Development Notes](#development-notes)

---

## Architecture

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

## Services

| Service | Port | Prefix | Purpose |
|---------|------|--------|---------|
| Frontend | 3000 | — | React UI, auth, dashboard, projects |
| Core Backend | 8000 | `/api/v1` | Auth, RBAC, projects, teams, chatbot |
| Smart Estimator | 8002 | `/api/v2` | BIM/PDF upload, cost estimation |

---

## Quick Start

### Prerequisites

- Python 3.10+
- Node.js 18+
- MySQL / MariaDB
- phpMyAdmin (optional, for DB management)

---

### 1. Database

Create a `passyo` database, then import the schema:

```bash
mysql -u root -p passyo < backend/core/passyo_schema.sql
```

> Alternatively, SQLAlchemy will auto-create tables on first startup in development mode.

---

### 2. Core Backend

```bash
cd backend/core
pip install -r requirements.txt
cp .env.example .env        # Fill in DATABASE_URL, SECRET_KEY, mail settings
```

```bash
# Recommended — run from backend/core:
python run_server.py

# Alternative — run from backend/ parent:
cd ..
uvicorn core.main:app --reload --port 8000
```

> **Important:** Do not run `uvicorn core.main:app` from inside `backend/core` — Python won't resolve the `core` package. Always use `python run_server.py` or run from the parent directory.

**Example `.env` for MySQL:**

```env
DATABASE_URL=mysql+aiomysql://root:YOUR_PASSWORD@localhost:3306/passyo
SECRET_KEY=your-32-char-minimum-secret-key-here
FRONTEND_URL=http://localhost:3000
HF_TOKEN=your_huggingface_token
HF_SPACE_ID=your-hf-username/your-space-name
```

---

### 3. Smart Estimator *(optional)*

Only needed if you're using the cost calculator feature.

```bash
cd backend/smart-estimator
pip install -r requirements.txt
python run_api.py    # Runs on port 8002
```

---

### 4. Frontend

```bash
cd frontend
npm install
cp .env.example .env.local    # Fill in API URLs
npm run dev
```

Open [http://localhost:3000/auth/login](http://localhost:3000/auth/login)

---

## User Types

### Company Account

Manages projects, teams, and subscriptions at the organizational level.

- Create and manage projects and teams
- Invite professionals by email
- View company-wide analytics dashboard
- Manage subscription plans

**Registration fields:** company name, registration number, industry, company size, company email, account email, password.

---

### Professional Account

Independent specialists (architects, engineers, project managers, etc.) who collaborate on projects.

- Join projects via company invitation or direct assignment
- View and manage assigned tasks
- Access profession profile stored in `professionals` table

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
    U->>F: Fill Sign Up form
    F->>A: POST /auth/register/{type}
    A->>D: Create user + profile (bcrypt hash)
    A->>D: Store OTP in email_verifications
    A->>E: Send 6-digit verification code
    U->>F: Enter verification code
    F->>A: POST /auth/verify-email
    A->>D: Activate user, issue JWT + refresh token

    U->>F: Sign In (select account type)
    F->>A: POST /auth/login {email, password, account_type}
    A->>D: Validate type + bcrypt password
    A->>F: access_token (15 min) + refresh_token (7 days)
    F->>A: GET /auth/me (Bearer token)
```

**Security features:**
- bcrypt password hashing
- JWT access tokens (15 min expiry)
- Hashed refresh tokens stored in DB (7 day expiry)
- Rate limiting on all auth endpoints
- RBAC enforced on all protected routes

---

## Role Hierarchy & Permissions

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
| **Company Admin** | All company settings, create/delete projects, manage teams, access financial data |
| **Team Lead** | Manage teams, create projects, approve reports |
| **Project Manager (Chef)** | Full project control, edit resources, approve avenants, edit today's report |
| **Site Manager** | Manage tasks, submit daily reports, view project |
| **Safety Officer** | View project and tasks (read-only) |
| **Professional** | View, create, and edit assigned tasks |

Permissions are stored in `permissions` / `role_permissions` tables and enforced via `rbac_service.check_user_permission()`.

---

## Database Schema

### Entity Relationship Diagram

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

### Table Reference

| Table | Purpose |
|-------|---------|
| `users` | Auth credentials, account type (company/professional), bcrypt password hash |
| `companies` | Company profile linked to owner user |
| `professionals` | Professional profile (name, profession, phone) |
| `email_verifications` | OTP codes for email verification |
| `refresh_tokens` | Hashed refresh token store |
| `roles` / `permissions` / `role_permissions` / `user_roles` | RBAC system |
| `projects` | Project metadata, budget, dates, progress, project_chef_id |
| `project_members` | Users assigned to projects |
| `teams` | Teams with unique `username` for lookup |
| `team_members` | Team membership with role (admin / member) |
| `team_projects` | Team ↔ project assignment |
| `project_team_invitations` | Team chef accepts project invite |
| `tasks` | Tasks with category (gros_oeuvre, etc.), team_id, status |
| `avenants` | Contract amendments |
| `attachments` | Technical attachments |
| `situations` | Billing situations |
| `resources` | Project resources (chef-only edit) |
| `reports` | Daily reports with report_date; chef can only edit today's |
| `calendar_events` | Calendar and planning events |
| `deadline_flags` | Deadline risk warnings |
| `subscriptions` | Company subscription plans |
| `invitations` | Company → professional email invitations |
| `notifications` | In-app notifications |
| `audit_logs` | Security audit trail |
| `chat_sessions` / `chat_messages` | AI chatbot conversation history |
| `project_files` | Uploaded BIM/PDF/CSV/IFC files per project |

Full SQL schema: [`backend/core/passyo_schema.sql`](backend/core/passyo_schema.sql)

---

## API Reference

- **Style:** REST over HTTPS, JSON body
- **Version prefix:** `/api/v1`
- **Auth:** `Authorization: Bearer <access_token>`
- **Interactive docs:** Swagger UI at `http://localhost:8000/docs`
- **Detailed reference:** [`docs/API.md`](docs/API.md)

### Route Groups

| Prefix | Description |
|--------|-------------|
| `/auth` | Register, login, verify email, refresh token, password reset |
| `/users` | Profile management, company member directory |
| `/companies` | Company profile CRUD |
| `/projects` | Projects, tasks, suivi, reports, deadline flags |
| `/teams` | Team CRUD, members, project assignment |
| `/invitations` | Company → professional invitation flow |
| `/subscriptions` | Plans, upgrade, cancel |
| `/notifications` | In-app notification feed |
| `/chatbot` | Chat sessions and RAG-based AI responses |
| `/dashboard` | Analytics with project filter |
| `/roles` | RBAC role assignment |
| `/audit` | Audit log queries |

---

## Project Suivi Workflow

1. **Create project** → assign teams using their unique `username`
2. **Upload file** (IFC / XLSX / PDF / CSV) → Smart Estimator parses it → returns cost and duration overview
3. **Tasks are generated** from the file (gros œuvre categories) → editable in the Planning view
4. **Calendar + Kanban** reflect task dates and statuses in real time
5. **Team chefs** progress tasks: `todo → in_progress → done`
6. **Project progress** is derived from the aggregate of all task completions
7. **Avenants** trigger notifications to the project chef for review
8. **Daily reports** are auto-generated from task activity; the project chef can edit today's report only
9. **Deadline flags** are raised automatically when progress is falling behind near the end date

---

## Subscription Plans

| Plan | Seats | Price/month | Features |
|------|-------|-------------|----------|
| Free | 1 | $0 | Up to 2 projects |
| Individual | 1 | $19 | Full features, single user |
| Team | 5 | $49 | Shared workspace, AI chatbot |
| Enterprise | Unlimited | $199 | Unlimited seats, SLA support |

Managed via:
- `GET /subscriptions/plans` — list available plans
- `GET /subscriptions/me` — current subscription
- `POST /subscriptions/upgrade` — upgrade plan

---

## Environment Variables

### Frontend — `frontend/.env.local`

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api/v1
NEXT_PUBLIC_ESTIMATOR_URL=http://127.0.0.1:8002
BACKEND_URL=http://127.0.0.1:8000
ESTIMATOR_URL=http://127.0.0.1:8002
```

### Core Backend — `backend/core/.env`

See [`backend/core/.env.example`](backend/core/.env.example) for the full list.

---

## Development Notes

- **Passwords** are hashed with bcrypt on the backend only — never store or transmit plaintext passwords
- **Login** validates both email/password and the selected account type — a company email cannot log in as a professional and vice versa
- **AI Chatbot** connects to a Hugging Face Space RAG model when `HF_TOKEN` and `HF_SPACE_ID` are set in the backend `.env`
- **Smart Estimator** is proxied through Next.js rewrites under `/estimator/*` — no CORS configuration needed on the frontend

---

## License

Proprietary — Passyo Construction Management Platform. All rights reserved.
