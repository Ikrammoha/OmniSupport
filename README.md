# OmniSupport

Customer Support Ticketing and SLA Management System developed for the OmniTeckno Full-Stack Development Challenge.

## Live Demo

- [Application](https://srv2278255.hstgr.cloud)
- [Swagger API](https://srv2278255.hstgr.cloud/api/docs/)
- [ReDoc](https://srv2278255.hstgr.cloud/api/redoc/)
- [Health Check](https://srv2278255.hstgr.cloud/api/v1/health/)

## Technology Stack

React, Vite, Django REST Framework, PostgreSQL 17, JWT,
Docker Compose, Gunicorn, Nginx and Ubuntu Linux.

## Features

- Customer registration and support portal.
- Ticket creation, classification and agent assignment.
- SLA policies and automated escalation.
- Ticket conversations and private internal notes.
- Secure attachment uploads and downloads.
- Knowledge base and publication management.
- Customer satisfaction surveys.
- Service metrics and performance dashboards.
- Administrator user and account management.
- Responsive desktop, tablet and mobile interfaces.

## User Roles

| Role | Demo username | Responsibilities |
|---|---|---|
| Customer | customer01 | Submit and track tickets |
| Support Agent | agent01 | Troubleshoot and resolve tickets |
| Team Lead | lead01 | Assign tickets and monitor SLAs |
| Administrator | admin | Manage accounts and system configuration |

Demo passwords are shared privately with evaluators.

## Ticket Workflow

```mermaid
flowchart LR
    Open --> Classified --> Assigned
    Assigned --> Acknowledged --> InProgress
    InProgress --> Resolved --> Closed
    Closed --> Survey
    Closed --> Reopened
    Reopened --> InProgress
    InProgress --> Escalated --> Resolved
```

The diagram shows the principal workflow. Additional transitions
are controlled by backend business rules.

## Local Setup

Prerequisites: Git, Docker and Docker Compose.

```bash
git clone https://github.com/Ikrammoha/OmniSupport.git
cd OmniSupport
cp .env.example .env
```

Configure the environment file with strong secrets and separate
database administrator and application credentials.

```bash
docker compose up -d --build
docker compose exec backend python manage.py seed_demo
```

Enter a strong demo password when prompted.

Open http://localhost:8080

Migrations and static file collection run automatically.

## Technical Documentation

- [System Architecture](docs/architecture.md)
- [Database Design and ERD](docs/database.md)
- [API Reference](docs/api.md)
- [Deployment Guide](docs/deployment.md)
- [OpenAPI Schema](docs/openapi.yaml)
- [Application Screenshots](docs/screenshots/)

## Security

JWT authentication, backend role permissions, ticket ownership
restrictions, password hashing, registration throttling,
private attachments, HTTPS, HSTS, environment-based secrets,
non-root application containers and a non-superuser database account.

## Testing

| Verification | Result |
|---|---|
| Backend automated tests | 72 passed |
| Frontend production build | Passed |
| Fresh Docker installation | Passed |
| Local end-to-end ticket workflow | Passed |
| Database persistence | Passed |
| Production access for all four roles | Passed |
| Production customer registration | Passed |
| Production administrator account creation | Passed |
| Local password reset and deactivation | Passed |
| HTTPS and database health | Passed |
| Certificate renewal simulation | Passed |

## Known Limitations

- No email verification or self-service password recovery.
- No antivirus scanning for uploaded attachments.
- JWT logout and password reset lack explicit token revocation.
- Aggregate reporting with limited historical analytics.
- Single-server deployment without automatic failover.
- Email uniqueness is validated at application level.
- Production registration throttling requires further verification.
- HSTS subdomain enforcement and preloading are disabled intentionally.
- Full ticket write workflow verified locally, not repeated on production.

## Author

**Ikram Mohamed Ahmed**

Developed for the OmniTeckno Full-Stack Development Challenge,
December 2026.
