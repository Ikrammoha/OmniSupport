# OmniSupport — Database Design

## 1. Core Entities

| Entity | Database table | Purpose |
|---|---|---|
| User | accounts_user | User accounts, authentication and roles |
| Category | tickets_category | Support request classification |
| Priority | tickets_priority | Ticket urgency levels |
| SLA | tickets_sla | Response and resolution time policies |
| Ticket | tickets_ticket | Customer support requests |
| Assignment | tickets_assignment | Agent assignment history |
| Comment | tickets_comment | Public replies and internal notes |
| Attachment | tickets_attachment | Uploaded file references |
| Survey | tickets_survey | Customer satisfaction feedback |
| KBArticle | knowledgebase_kbarticle | Knowledge base articles |

The ten models listed above represent the core
application data structure.

## 2. Entity Relationship Diagram

```mermaid
erDiagram

    USER {
        bigint id PK
        varchar username UK
        varchar email
        varchar first_name
        varchar last_name
        varchar password
        varchar role
        boolean is_active
        boolean is_staff
        boolean is_superuser
        datetime date_joined
        datetime last_login
    }

    CATEGORY {
        bigint id PK
        varchar name UK
        text description
        boolean is_active
        datetime created_at
    }

    PRIORITY {
        bigint id PK
        varchar name UK
        text description
        datetime created_at
    }

    SLA {
        bigint id PK
        bigint priority_id FK, UK
        int response_time_minutes
        int resolution_time_minutes
        boolean is_active
        datetime created_at
        datetime updated_at
    }

    TICKET {
        bigint id PK
        varchar subject
        text description
        bigint customer_id FK
        bigint category_id FK
        bigint priority_id FK
        bigint assigned_agent_id FK
        varchar status
        datetime response_due_at
        datetime resolution_due_at
        datetime acknowledged_at
        datetime resolved_at
        datetime closed_at
        datetime created_at
        datetime updated_at
    }

    ASSIGNMENT {
        bigint id PK
        bigint ticket_id FK
        bigint agent_id FK
        bigint assigned_by_id FK
        datetime assigned_at
        datetime ended_at
    }

    COMMENT {
        bigint id PK
        bigint ticket_id FK
        bigint author_id FK
        text body
        boolean is_internal
        datetime created_at
    }

    ATTACHMENT {
        bigint id PK
        bigint ticket_id FK
        bigint uploaded_by_id FK
        varchar file
        varchar original_name
        datetime uploaded_at
    }

    SURVEY {
        bigint id PK
        bigint ticket_id FK, UK
        bigint customer_id FK
        int rating
        text feedback
        datetime created_at
    }

    KBARTICLE {
        bigint id PK
        varchar title
        text content
        bigint category_id FK
        bigint author_id FK
        boolean is_published
        datetime created_at
        datetime updated_at
    }

    USER ||--o{ TICKET : creates
    USER o|--o{ TICKET : handles
    CATEGORY o|--o{ TICKET : classifies
    PRIORITY o|--o{ TICKET : prioritizes
    PRIORITY ||--o| SLA : defines
    TICKET ||--o{ ASSIGNMENT : records
    USER ||--o{ ASSIGNMENT : receives
    USER ||--o{ ASSIGNMENT : authorizes
    TICKET ||--o{ COMMENT : contains
    USER ||--o{ COMMENT : writes
    TICKET ||--o{ ATTACHMENT : contains
    USER ||--o{ ATTACHMENT : uploads
    TICKET ||--o| SURVEY : receives
    USER ||--o{ SURVEY : submits
    CATEGORY ||--o{ KBARTICLE : groups
    USER ||--o{ KBARTICLE : authors
```

The diagram focuses on the application domain.
Django authentication group and permission tables
are omitted for readability.

## 3. SLA Policies

Each priority can have one SLA policy.

The one-to-one relationship prevents multiple SLA
policy records for the same priority.

SLA policies define:

- Response time in minutes.
- Resolution time in minutes.
- Active or inactive status.

Ticket deadline timestamps are calculated during
classification using the applicable policy.

Response and resolution breach indicators are
calculated from deadline and completion timestamps.

These indicators are computed properties rather
than separate stored database columns.

## 4. Database Integrity

| Mechanism | Implementation |
|---|---|
| Primary keys | Django-generated identifiers |
| Foreign keys | Relationships between application entities |
| Unique username | User authentication identity |
| Unique category name | Prevent duplicate category names |
| Unique priority name | Prevent duplicate priority levels |
| One-to-one SLA relationship | Maximum one SLA per priority |
| One-to-one survey relationship | Maximum one survey per ticket |
| PROTECT deletion behavior | Preserve referenced users and classification records |
| CASCADE deletion behavior | Remove dependent ticket records if a ticket is deleted |
| Nullable relationships | Support tickets awaiting classification or assignment |
| Model choices | Defined role, priority, status and rating values |
| Serializer validation | Application-level input and business rule validation |

Model choices are not presented as independent
database CHECK constraints unless explicitly defined.

## 5. Database Indexes

The Ticket model defines three composite indexes:

| Indexed fields | Purpose |
|---|---|
| status, created_at | Status-based ticket lists and date ordering |
| customer, status | Customer-specific ticket queries |
| assigned_agent, status | Agent queue and status queries |

Django also creates indexes for applicable foreign keys
and unique fields.

## 6. Database Migrations

Apply migrations:

    python manage.py migrate

Check for unrecorded model changes:

    python manage.py makemigrations --check --dry-run

Display migration status:

    python manage.py showmigrations

Docker deployment applies migrations automatically
during backend startup.

## 7. Current Database Limitations

- Email uniqueness is enforced at application level,
  not through a database-level unique constraint.
- Historical SLA reporting is limited.
- No dedicated immutable audit-log model.
- Attachment contents are stored outside PostgreSQL.
- Automated off-site backup and recovery procedures
  require further operational configuration.

