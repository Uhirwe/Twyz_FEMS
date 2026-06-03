# Fire Extinguisher Management System — Project Report

## 1. Introduction

The Fire Extinguisher Management System (FEMS) is a web-based application designed to manage fire extinguisher inventory, schedule inspections, log maintenance activities, generate compliance reports, and administer users with role-based access control. The system is built using a RESTful microservices architecture to ensure scalability, maintainability, and high availability.

## 2. Objectives

- Provide centralized management of fire extinguisher records
- Enable inspection scheduling with inspector assignment and notifications
- Support maintenance activity logging by inspectors
- Generate real-time reports with PDF and CSV export
- Implement secure authentication and role-based authorization
- Deliver a responsive, user-friendly interface

## 3. System Design

### 3.1 Microservices

Seven independent microservices were implemented:

1. **Authentication Service** — Registration, login, logout, JWT management, password recovery
2. **User Management Service** — User CRUD, profile updates, password changes
3. **Fire Extinguisher Service** — CRUD operations with search, filter, and pagination
4. **Inspection Service** — Scheduling, status tracking, inspector notifications
5. **Maintenance Service** — Maintenance record creation and retrieval
6. **Notification Service** — User notifications with read/unread status
7. **Reporting Service** — Inventory, inspection, expiry, and maintenance reports with export

An **API Gateway** aggregates all services behind a single endpoint (`/api`).

### 3.2 Database Design

PostgreSQL was chosen for its ACID compliance and relational integrity. The schema includes:

- **users** — User accounts with role enum (admin, inspector, user)
- **fire_extinguishers** — Equipment records with type and size enums
- **inspections** — Scheduled inspections with status tracking
- **maintenance_records** — Service history with action and conditions
- **notifications** — User alerts linked to entities
- **audit_logs** — Complete audit trail of system actions
- **refresh_tokens** / **password_reset_tokens** — Session and recovery support

### 3.3 API Documentation

All APIs are documented using OpenAPI 3.0 specification (`docs/openapi/fems-api.yaml`) with Swagger UI available on each microservice at `/api-docs`.

### 3.4 UI/UX Design

The frontend features a fire-safety themed design with:

- Dark sidebar navigation with flame accent colors
- Card-based dashboard with real-time statistics
- Responsive tables with search, filter, and pagination
- Modal forms for create/edit operations
- Confirmation dialogs for destructive actions
- Toast notifications for success and error feedback

**Screens implemented:**
- User Registration, Login
- Dashboard, User Management
- Fire Extinguisher Management
- Inspection Scheduling, Maintenance Logging
- Reports Dashboard, Profile Management

## 4. Implementation

### 4.1 Technology Stack

| Component | Technology |
|-----------|------------|
| Frontend | React 18, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | PostgreSQL 16 |
| Authentication | JWT (jsonwebtoken) |
| Validation | Zod |
| Documentation | Swagger UI, OpenAPI 3.0 |
| Reports | PDFKit (PDF), custom CSV generator |

### 4.2 Security

- Password hashing with bcrypt (cost factor 12)
- JWT access tokens (1 hour) and refresh tokens (7 days)
- Role-based access control on all protected endpoints
- Helmet security headers, CORS, rate limiting
- Input validation and SQL injection prevention via parameterized queries
- Comprehensive audit logging

### 4.3 Key Features

- **Pagination** on all list endpoints (users, extinguishers, inspections, maintenance, reports)
- **Search and filtering** on extinguishers and users
- **Notifications** triggered on inspection scheduling
- **Report exports** in PDF and CSV formats
- **Audit logs** for login, CRUD, inspection, and maintenance activities

## 5. Testing

34 API test cases were executed covering:

- Authentication and authorization
- CRUD operations with validation
- Pagination and filtering
- Report generation and export
- Error handling

All tests passed (100% pass rate). Results documented in `docs/api-test-results.md`.

## 6. Deployment

The system can be deployed using Docker Compose for PostgreSQL and npm scripts for service orchestration:

```bash
docker compose up -d    # PostgreSQL
npm install             # Dependencies
npm run dev             # All services + frontend
```

Database exports can be generated with `node database/export-db.js`.

## 7. Conclusion

The FEMS project successfully implements a complete fire extinguisher management platform using modern web technologies and microservices architecture. The system meets all specified requirements including JWT authentication, RBAC, pagination, audit logging, notifications, report exports, and a responsive React frontend.

## 8. Future Enhancements

- Email integration for password reset and notifications
- WebSocket real-time notification push
- Mobile application (React Native)
- Event-driven architecture with message queue (RabbitMQ/Kafka)
- Kubernetes deployment manifests
- Automated CI/CD pipeline
