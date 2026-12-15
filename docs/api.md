# API Reference

Base path: `/api/v1/`

- Swagger UI: `/api/docs/`
- ReDoc: `/api/redoc/`
- OpenAPI specification: [openapi.yaml](openapi.yaml)

## Authentication

Login using `POST /auth/login/`:

```json
{
  "username": "customer01",
  "password": "<demo_password>"
}
```

Protected requests require:

```http
Authorization: Bearer <access_token>
```

Access tokens expire after 15 minutes and refresh tokens after one day.

## Main Endpoints

All paths below are relative to `/api/v1/`.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /auth/register/ | Customer registration |
| POST | /auth/login/ | Login |
| POST | /auth/refresh/ | Refresh token |
| GET | /auth/me/ | Current user |
| GET | /auth/agents/ | Available agents |
| GET, POST | /auth/users/ | List or create users |
| GET, PATCH, PUT | /auth/users/{id}/ | View or update account |
| POST | /auth/users/{id}/reset-password/ | Reset password |
| GET, POST | /tickets/ | List or create tickets |
| GET | /tickets/{id}/ | Ticket details |
| GET, POST | /tickets/{id}/comments/ | Replies and notes |
| GET, POST | /tickets/{id}/attachments/ | Attachments |
| GET | /tickets/{id}/attachments/{attachment_id}/download/ | Download |
| GET, POST | /tickets/{id}/survey/ | Customer feedback |
| GET, POST | /categories/ | Categories |
| GET, POST | /priorities/ | Priorities |
| GET, POST | /sla-policies/ | SLA policies |
| GET, POST | /articles/ | Knowledge base |
| POST | /articles/{id}/publish/ | Publish article |
| POST | /articles/{id}/unpublish/ | Unpublish article |
| GET | /reports/service-metrics/ | Performance metrics |
| GET | /health/ | Database health |

Configuration and article detail endpoints support permitted updates.

## Ticket Workflow

POST `/tickets/{id}/{action}/`

Available actions:

- classify
- assign
- acknowledge
- start-work
- escalate
- resolve
- close

Actions require appropriate roles and valid ticket states.
A customer reply to a closed ticket reopens it.

## Example: Create Ticket

POST `/tickets/`

```json
{
  "subject": "Account access problem",
  "description": "I cannot sign in to my account."
}
```

## Access and Validation

Customers access their own tickets, agents access assigned
tickets, and team leads and administrators access all tickets.

Internal notes are hidden from customers.
Attachments support PDF, PNG and JPEG files up to 5 MiB.

Applicable list endpoints support search, filtering and
pagination with a default page size of 10.

## Schema Verification

Generated December 15, 2026: zero validation errors and
one automatically resolved role-enum naming warning.

Some custom action schemas require further annotations.
