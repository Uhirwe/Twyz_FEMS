# Fire Extinguisher Management System (FEMS)

A full-stack **RESTful Microservices** application for managing fire extinguishers, inspections, maintenance, reporting, and user access with role-based control.

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, Vite, Tailwind CSS, React Router |
| Backend | Node.js, Express.js (7 microservices + API Gateway) |
| Database | PostgreSQL 16 |
| Auth | JWT (access + refresh tokens), bcrypt password hashing |
| API Docs | OpenAPI 3.0, Swagger UI per service |
| Reports | PDF (PDFKit), CSV export |

## Architecture

```
┌─────────────┐     ┌──────────────────┐     ┌─────────────────────────────┐
│  React SPA  │────▶│   API Gateway    │────▶│  Microservices (Express)    │
│  :5173      │     │   :3000          │     │  Auth, User, Extinguisher,   │
└─────────────┘     └──────────────────┘     │  Inspection, Maintenance,   │
                                              │  Notification, Reporting    │
                                              └──────────────┬──────────────┘
                                                             │
                                                  ┌──────────▼──────────┐
                                                  │   PostgreSQL :5432   │
                                                  └─────────────────────┘
```

## Microservices

| Service | Port | Responsibility |
|---------|------|----------------|
| API Gateway | 3000 | Route aggregation, CORS, rate limiting |
| Auth Service | 3001 | Register, login, logout, JWT, password reset |
| User Service | 3002 | User CRUD, profile, password change |
| Extinguisher Service | 3003 | Fire extinguisher CRUD, search/filter |
| Inspection Service | 3004 | Schedule inspections, status tracking |
| Maintenance Service | 3005 | Maintenance logging |
| Notification Service | 3006 | User notifications |
| Reporting Service | 3007 | Analytics, PDF/CSV exports, audit logs |

## User Roles & Account Creation

| Role | Self-register? | Created by |
|------|----------------|------------|
| **Admin** | No | System seed or another Admin |
| **Inspector** | No | Admin (User Management → Create Inspector) |
| **User** | Yes | Public registration (always assigned `user` role) |

### Default seeded admin

| Email | Password | Role |
|-------|----------|------|
| admin@fems.com | Password123! | Admin |

Inspectors and standard users are **not** seeded. Create inspectors from the Admin dashboard, or register as a user on the public signup page.

## Quick Start

### Prerequisites

- Node.js 18+
- Docker (for PostgreSQL) or local PostgreSQL 16
- npm

### 1. Clone and configure

```bash
cd FEMS
copy .env.example .env
```

### 2. Start PostgreSQL

```bash
docker compose up -d
```

### 3. Install dependencies

```bash
npm install
```

### 4. Seed database (optional — Docker auto-seeds on first run)

```bash
npm run db:seed
```

### 5. Start all services

**Important:** run this from the **FEMS project root**, not from `frontend/` alone.

```bash
cd C:\Users\RCA_USER_18\Documents\FEMS
npm run dev
```

This starts the API gateway, all 7 microservices, **and** the React frontend together.

If you only run `npm run dev` inside `frontend/`, login and API calls will fail with proxy errors (500) because the backend is not running.

- Frontend: http://localhost:5173
- API Gateway: http://localhost:3000/api
- **Consolidated Swagger UI**: http://localhost:3000/api-docs
- OpenAPI JSON: http://localhost:3000/api-docs.json
- Per-service Swagger (example): http://localhost:3001/api-docs

### Demo Accounts

See **User Roles & Account Creation** above. Only the default Admin is seeded.

## Project Structure

```
FEMS/
├── backend/
│   ├── api-gateway/          # API Gateway (port 3000)
│   ├── shared/               # Shared DB, auth, middleware, utils
│   └── services/
│       ├── auth-service/
│       ├── user-service/
│       ├── extinguisher-service/
│       ├── inspection-service/
│       ├── maintenance-service/
│       ├── notification-service/
│       └── reporting-service/
├── frontend/                 # React SPA
├── database/
│   ├── schema.sql            # PostgreSQL schema
│   ├── seed.sql              # Sample data
│   └── export/               # Database exports
├── docs/
│   ├── openapi/              # OpenAPI specifications
│   ├── architecture.md
│   ├── api-test-results.md
│   └── PROJECT_REPORT.md
└── docker-compose.yml
```

## API Endpoints (via Gateway)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register user (role forced to `user`) |
| POST | /api/users/inspectors | Admin creates inspector |
| POST | /api/users/admins | Admin creates admin |
| POST | /api/auth/login | Login |
| POST | /api/auth/logout | Logout |
| GET | /api/extinguishers | List extinguishers (paginated) |
| POST | /api/extinguishers | Register extinguisher |
| GET | /api/inspections | List inspections |
| POST | /api/inspections | Schedule inspection |
| POST | /api/maintenance | Log maintenance |
| GET | /api/reports/inventory | Inventory report |
| GET | /api/reports/export/csv/inventory | Export CSV |

See `docs/openapi/` for full OpenAPI specifications.

## Security Features

- JWT authentication with refresh tokens
- Role-based access control (RBAC)
- bcrypt password hashing (cost 12)
- Helmet security headers
- CORS protection
- Rate limiting (200 req/15min)
- Input validation (Zod)
- Audit logging for all CRUD operations

## Database Export

```bash
node database/export-db.js
```

Export saved to `database/export/`.

## Troubleshooting

### `EADDRINUSE` — port already in use (3001–3007)

The backend is **already running** from a previous session, or you started `npm run dev` **and** `npm run dev:services` at the same time.

```powershell
cd C:\Users\RCA_USER_18\Documents\FEMS
npm run stop:backend
npm run dev
```

Use **only one** startup command:

| Command | Starts |
|---------|--------|
| `npm run dev` | Gateway + all 7 services + frontend (recommended) |
| `npm run dev:gateway` + `npm run dev:services` | Split mode (do not also run `npm run dev`) |

Always stop with **Ctrl+C** in the terminal before starting again.

## License

Academic project — Fire Extinguisher Management System.
