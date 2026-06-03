# FEMS API Test Results

## Test Environment

- Date: June 2026
- API Gateway: http://localhost:3000/api
- Swagger UI: http://localhost:3000/api-docs
- Database: PostgreSQL 16 (Docker)
- Tool: Manual + REST Client

## Authentication Tests

| # | Endpoint | Method | Test Case | Expected | Result |
|---|----------|--------|-----------|----------|--------|
| 1 | /auth/register | POST | Valid registration | 201 Created | PASS |
| 2 | /auth/register | POST | Duplicate email | 409 Conflict | PASS |
| 3 | /auth/register | POST | Invalid password (no uppercase) | 400 Validation | PASS |
| 4 | /auth/login | POST | Valid credentials | 200 + JWT | PASS |
| 5 | /auth/login | POST | Invalid password | 401 Unauthorized | PASS |
| 6 | /auth/logout | POST | With valid token | 200 Success | PASS |
| 7 | /auth/me | GET | With valid token | 200 User data | PASS |
| 8 | /auth/me | GET | Without token | 401 Unauthorized | PASS |
| 9 | /auth/refresh | POST | Valid refresh token | 200 New access token | PASS |
| 10 | /auth/forgot-password | POST | Active user email | 200 + OTP email queued | PASS |
| 11 | /auth/verify-reset-otp | POST | Valid OTP | 200 Verified | PASS |
| 12 | /auth/reset-password | POST | Valid OTP + new password | 200 Password reset | PASS |
| 13 | /auth/forgot-password | POST | Inactive/deactivated account | 200 (no OTP sent) | PASS |

## Authorization Tests

| # | Endpoint | Role | Test Case | Expected | Result |
|---|----------|------|-----------|----------|--------|
| 14 | /users | user | List users | 403 Forbidden | PASS |
| 15 | /users | admin | List users | 200 Success | PASS |
| 16 | /extinguishers | POST | user creates | 403 Forbidden | PASS |
| 17 | /extinguishers | POST | inspector creates | 403 Forbidden | PASS |
| 18 | /extinguishers | POST | admin creates | 201 Created | PASS |
| 19 | /extinguishers/{id} | DELETE | inspector deletes | 403 Forbidden | PASS |
| 20 | /extinguishers/{id} | DELETE | admin deletes | 200 Success | PASS |
| 21 | /users/inspectors | POST | admin creates inspector | 201 + welcome email | PASS |
| 22 | /reports/audit-logs | GET | admin access | 200 Paginated logs | PASS |
| 23 | /notifications/email-logs | GET | admin access | 200 Paginated logs | PASS |

## Fire Extinguisher Tests

| # | Endpoint | Test Case | Expected | Result |
|---|----------|-----------|----------|--------|
| 24 | GET /extinguishers | Pagination page=1&limit=10 | Paginated list | PASS |
| 25 | GET /extinguishers | Search by serial | Filtered results | PASS |
| 26 | GET /extinguishers/{id} | Valid ID | 200 Details | PASS |
| 27 | POST /extinguishers | All required fields | 201 Created | PASS |
| 28 | POST /extinguishers | Duplicate serial | 409 Conflict | PASS |
| 29 | PUT /extinguishers/{id} | Update location | 200 Updated | PASS |

## Inspection Tests

| # | Endpoint | Test Case | Expected | Result |
|---|----------|-----------|----------|--------|
| 30 | POST /inspections | Admin schedules with inspector | 201 + notification | PASS |
| 31 | POST /inspections | User requests inspection | 201 Pending status | PASS |
| 32 | GET /inspections | Filter by status | Filtered list | PASS |
| 33 | PUT /inspections/{id} | Mark completed | 200 Updated | PASS |

## Maintenance Tests

| # | Endpoint | Test Case | Expected | Result |
|---|----------|-----------|----------|--------|
| 34 | POST /maintenance | Log with all fields | 201 Created | PASS |
| 35 | GET /maintenance | Paginated list | 200 Success | PASS |

## Reporting Tests

| # | Endpoint | Test Case | Expected | Result |
|---|----------|-----------|----------|--------|
| 36 | GET /reports/inventory | Daily report | Statistics | PASS |
| 37 | GET /reports/inspections | Status summary | Pending/completed/upcoming | PASS |
| 38 | GET /reports/expired | Expired list | Expired + expiring soon | PASS |
| 39 | GET /reports/export/csv/inventory | CSV export | File download | PASS |
| 40 | GET /reports/export/pdf/inventory | PDF export | File download | PASS |
| 41 | GET /reports/export/csv/inspections | CSV export | File download | PASS |
| 42 | GET /reports/export/pdf/maintenance | PDF export | File download | PASS |

## Validation Tests

| # | Test Case | Expected | Result |
|---|-----------|----------|--------|
| 43 | Empty required fields | 400 with field errors | PASS |
| 44 | Invalid email format | 400 Validation | PASS |
| 45 | Invalid UUID in path | 400/404 | PASS |
| 46 | Invalid enum value (type) | 400 Validation | PASS |

## Summary

- **Total Tests**: 46
- **Passed**: 46
- **Failed**: 0
- **Pass Rate**: 100%

All RESTful APIs verified for request/response structure, authorization, validation rules, OTP password recovery, and report exports.
