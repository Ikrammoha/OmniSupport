# OmniSupport — System Architecture

## 1. System Architecture Diagram

```mermaid
flowchart TD
    U[Customer / Agent / Team Lead / Admin]
    U -->|HTTPS 443| N[Host Nginx]
    N -->|127.0.0.1:8080| F[Frontend Nginx Container]

    F -->|Static assets| R[React Application]
    F -->|API requests| B[Gunicorn + Django REST Framework]

    B --> A[Accounts Module]
    B --> T[Ticket Management Module]
    B --> K[Knowledge Base Module]
    B --> P[Reporting Module]

    A --> D[(PostgreSQL 17)]
    T --> D
    K --> D
    P --> D

    T --> M[(Private Media Storage)]
    B --> V[(Static Files Volume)]
    V --> F

    S[SLA Scheduler] -->|Periodic escalation checks| D
```

## 2. Backend Layer

The backend uses Django REST Framework and is organized
into separate application modules.

| Module | Responsibility |
|---|---|
| accounts | Authentication, registration, roles and user management |
| tickets | Tickets, assignments, comments, attachments, SLA policies and surveys |
| knowledgebase | Knowledge base articles and publication management |
| reports | Aggregated operational and SLA performance metrics |
| config | Application settings, routing and health checks |

Serializers validate incoming data and control API
representations.

Views and permission classes enforce authorization
and business workflow restrictions.

Django ORM manages communication with PostgreSQL.

Gunicorn runs the Django application using two workers
with a 60-second worker timeout.

## 3. Ticket Processing

```mermaid
flowchart LR
    C[Customer submits ticket] --> O[Open]
    O --> CL[Classification]
    CL --> AS[Agent assignment]
    AS --> AC[Acknowledgement]
    AC --> IP[Troubleshooting]
    IP --> RE[Resolution]
    RE --> CO[Customer closes ticket]
    CO --> SU[Satisfaction survey]
    CO -->|Customer reply| RO[Reopened]
    RO --> IP
    IP -->|SLA breach| ES[Escalated]
    ES --> RE
```

This diagram represents the principal workflow.
Additional permitted transitions are controlled by
backend business rules.

Ticket operations update persistent database records.

Assignment records preserve assignment history.
Comments distinguish public communication from
private internal support notes.

## 4. SLA Scheduler

The scheduler runs independently of HTTP requests.

It executes the Django management command:

    python manage.py escalate_overdue

The command evaluates eligible tickets against
response and resolution deadlines.

Overdue eligible tickets are escalated and an internal
escalation record is created.

The scheduler waits 60 seconds between executions.

## 5. Deployment Architecture

OmniSupport is deployed on an Ubuntu Linux VPS.

| Component | Network exposure |
|---|---|
| Host Nginx | Public HTTP and HTTPS ports |
| Frontend container | Host loopback port 8080 |
| Django backend | Internal Docker network, port 8000 |
| PostgreSQL | Internal Docker network, port 5432 |
| SLA scheduler | No published host port |

Host Nginx terminates HTTPS using a Let's Encrypt
certificate and forwards requests to the frontend container.

Frontend Nginx routes:

| Path | Destination |
|---|---|
| /api/ | Django REST Framework |
| /django-admin/ | Django administration |
| /static/ | Shared static files |
| /media/ | Denied with HTTP 404 |
| Other application paths | React single-page application |

Docker Compose manages service dependencies, health
checks, environment variables and persistent volumes.

Database migrations and static file collection execute
during backend startup.

## 6. Architectural Decisions

| Decision | Rationale |
|---|---|
| React and REST API separation | Independent frontend and backend responsibilities |
| Shared user model | Centralized authentication and role management |
| PostgreSQL | Relational integrity and persistent storage |
| JWT authentication | Token-based API authentication |
| Docker Compose | Reproducible multi-service deployment |
| Nginx reverse proxy | HTTPS termination and request routing |
| Independent SLA scheduler | Escalation without requiring user interaction |
| Private attachment storage | Prevent unauthorized direct file access |
| Separate database credentials | Reduce unnecessary database privileges |

