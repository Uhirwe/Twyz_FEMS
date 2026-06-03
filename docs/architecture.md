# FEMS System Architecture

## Overview

The Fire Extinguisher Management System follows a **microservices architecture** with a React SPA frontend, API Gateway, seven independent backend services, and a shared PostgreSQL database.

## Architecture Diagram

```mermaid
flowchart TB
    subgraph Client["Client Layer"]
        FE["React Frontend<br/>(Vite + Tailwind)"]
    end

    subgraph Gateway["API Layer"]
        AG["API Gateway<br/>:3000"]
    end

    subgraph Services["Microservices Layer"]
        AUTH["Auth Service<br/>:3001"]
        USER["User Service<br/>:3002"]
        EXT["Extinguisher Service<br/>:3003"]
        INS["Inspection Service<br/>:3004"]
        MAINT["Maintenance Service<br/>:3005"]
        NOTIF["Notification Service<br/>:3006"]
        REPORT["Reporting Service<br/>:3007"]
    end

    subgraph Data["Data Layer"]
        DB[("PostgreSQL<br/>:5432")]
    end

    FE -->|REST/JSON + JWT| AG
    AG --> AUTH
    AG --> USER
    AG --> EXT
    AG --> INS
    AG --> MAINT
    AG --> NOTIF
    AG --> REPORT

    AUTH --> DB
    USER --> DB
    EXT --> DB
    INS --> DB
    MAINT --> DB
    NOTIF --> DB
    REPORT --> DB

    INS -.->|creates| NOTIF
```

## Component Details

### Frontend (React)

- Single Page Application with client-side routing
- JWT stored in localStorage with automatic refresh
- Role-based navigation and route protection
- Toast notifications (success/error) at bottom of screen
- Confirmation dialogs for destructive actions (delete, logout, password change)
- Responsive design for mobile, tablet, and desktop

### API Gateway

- Single entry point for all client requests
- Proxies to appropriate microservice
- Applies shared security middleware (Helmet, CORS, rate limiting)
- Health check endpoint

### Authentication Service

- User registration with validation
- Login/logout with JWT access + refresh tokens
- Password reset flow
- Session management via refresh token table

### Shared Library (`@fems/shared`)

- Database connection pool
- JWT utilities
- Auth middleware (authenticate, authorize)
- Audit logging
- Pagination helpers
- Swagger setup
- Error handling

## Database Schema

### Entity Relationship

```mermaid
erDiagram
    USERS ||--o{ INSPECTIONS : inspects
    USERS ||--o{ MAINTENANCE_RECORDS : performs
    USERS ||--o{ NOTIFICATIONS : receives
    USERS ||--o{ AUDIT_LOGS : generates
    FIRE_EXTINGUISHERS ||--o{ INSPECTIONS : has
    FIRE_EXTINGUISHERS ||--o{ MAINTENANCE_RECORDS : has

    USERS {
        uuid id PK
        varchar first_name
        varchar last_name
        varchar email UK
        varchar password_hash
        enum role
        boolean is_active
    }

    FIRE_EXTINGUISHERS {
        uuid id PK
        varchar serial_number UK
        varchar location
        enum type
        enum size
        date installation_date
        date expiry_date
    }

    INSPECTIONS {
        uuid id PK
        uuid extinguisher_id FK
        uuid inspector_id FK
        date scheduled_date
        time scheduled_time
        enum status
    }

    MAINTENANCE_RECORDS {
        uuid id PK
        uuid extinguisher_id FK
        uuid inspector_id FK
        text action_taken
        date date_of_action
        text conditions_noted
    }

    NOTIFICATIONS {
        uuid id PK
        uuid user_id FK
        text message
        enum status
        timestamp date_created
    }
```

## Security Architecture

1. **Authentication**: JWT bearer tokens (1h expiry)
2. **Authorization**: Role-based middleware on each endpoint
3. **Password Security**: bcrypt with cost factor 12
4. **Transport**: CORS restricted to frontend origin
5. **Input Validation**: Zod schemas on all write endpoints
6. **Audit Trail**: All CRUD, login, and report actions logged

## Scalability Considerations

- Each microservice can be independently scaled horizontally
- Database connection pooling (max 20 connections per service)
- Stateless services enable load balancing
- API Gateway can be replaced with NGINX/Kong in production
- Services communicate via shared database (can migrate to event-driven with message queue)

## UI/UX Screens

| Screen | Route | Access |
|--------|-------|--------|
| Login | /login | Public |
| Registration | /register | Public |
| Dashboard | /dashboard | All roles |
| User Management | /users | Admin |
| Fire Extinguishers | /extinguishers | All roles |
| Inspection Scheduling | /inspections | All roles |
| Maintenance Logging | /maintenance | Admin, Inspector |
| Reports Dashboard | /reports | Admin, Inspector |
| Profile Management | /profile | All roles |

## Deployment Topology

```
Docker Compose (Development)
├── postgres:16-alpine
├── 7 Node.js microservices
├── API Gateway
└── React dev server (Vite)

Production (Recommended)
├── Kubernetes / Docker Swarm
├── Managed PostgreSQL (RDS/Cloud SQL)
├── NGINX reverse proxy + SSL
└── Static frontend (CDN)
```
