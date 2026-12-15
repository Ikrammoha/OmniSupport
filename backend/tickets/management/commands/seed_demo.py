import getpass
from django.core.management import call_command

from knowledgebase.models import KBArticle
from django.core.management.base import BaseCommand, CommandError
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import transaction

from accounts.models import User
from datetime import timedelta
from django.utils import timezone

from tickets.models import (
    Category,
    Priority,
    SLA,
    Ticket,
    Assignment,
    Comment,
    Survey,
)


class Command(BaseCommand):

    help = "Create fictional OmniSupport demonstration data"

    @transaction.atomic
    def handle(self, *args, **options):

        password = getpass.getpass(
            "Enter password for new demo users: "
        )

        try:
            validate_password(password)

        except ValidationError as error:
            raise CommandError(" ".join(error.messages))

        call_command("seed_data")

        customers = [
            ("customer01", "Ali", "Mohamed"),
            ("customer02", "Amina", "Hassan"),
            ("customer03", "Omar", "Ali"),
            ("customer04", "Sarah", "Ahmed"),
            ("customer05", "Yusuf", "Mohamed"),
        ]

        agents = [
            ("agent01", "Ahmed", "Hassan"),
            ("agent02", "Hassan", "Ibrahim"),
            ("agent03", "Maryam", "Abdi"),
        ]

        for username, first_name, last_name in customers:

            user, created = User.objects.get_or_create(
                username=username,
                defaults={
                    "first_name": first_name,
                    "last_name": last_name,
                    "email": f"{username}@example.com",
                    "role": User.Role.CUSTOMER,
                }
            )

            if created:
                user.set_password(password)
                user.save()

                self.stdout.write(
                    self.style.SUCCESS(
                        f"Created customer: {username}"
                    )
                )

        for username, first_name, last_name in agents:

            user, created = User.objects.get_or_create(
                username=username,
                defaults={
                    "first_name": first_name,
                    "last_name": last_name,
                    "email": f"{username}@example.com",
                    "role": User.Role.AGENT,
                }
            )

            if created:
                user.set_password(password)
                user.save()

                self.stdout.write(
                    self.style.SUCCESS(
                        f"Created agent: {username}"
                    )
                )

        self.stdout.write(
            self.style.SUCCESS(
                "Demo users are ready."
            )
        )

        demo_tickets = [
            ("Email notifications not received", "OPEN"),
            ("Unable to update profile", "OPEN"),
            ("Incorrect invoice amount", "OPEN"),
            ("Dashboard loading slowly", "CLASSIFIED"),
            ("Request for account upgrade", "CLASSIFIED"),
            ("Payment confirmation missing", "ASSIGNED"),
            ("Unable to download report", "ASSIGNED"),
            ("Account verification problem", "ACKNOWLEDGED"),
            ("Application login error", "ACKNOWLEDGED"),
            ("Dashboard data not updating", "IN_PROGRESS"),
            ("Duplicate payment transaction", "IN_PROGRESS"),
            ("Service connection failure", "ESCALATED"),
            ("Password assistance request", "RESOLVED"),
            ("Profile information corrected", "CLOSED"),
            ("Billing information corrected", "CLOSED"),
            ("Notification issue resolved", "CLOSED"),
            ("Account access restored", "CLOSED"),
            ("Recurring dashboard problem", "REOPENED"),
        ]

        categories = list(
            Category.objects.filter(is_active=True).order_by("id")
        )

        priorities = list(
            Priority.objects.order_by("id")
        )

        customer_users = list(
            User.objects.filter(
                role=User.Role.CUSTOMER,
                is_active=True
            ).order_by("id")
        )

        agent_users = list(
            User.objects.filter(
                role=User.Role.AGENT,
                is_active=True
            ).order_by("id")
        )

        lead, created = User.objects.get_or_create(
            username="lead01",
            defaults={
                "first_name": "Fatima",
                "last_name": "Ahmed",
                "email": "lead01@example.com",
                "role": User.Role.TEAM_LEAD,
            }
        )

        if created:
            lead.set_password(password)
            lead.save()

        admin, created = User.objects.get_or_create(
            username="admin",
            defaults={
                "first_name": "Demo",
                "last_name": "Administrator",
                "email": "admin@example.com",
                "role": User.Role.ADMIN,
            }
        )

        if created:
            admin.set_password(password)
            admin.save()

        self.stdout.write(
            self.style.SUCCESS("Team lead and administrator are ready.")
        )

        now = timezone.now()

        created_count = 0
        for index, (subject, ticket_status) in enumerate(demo_tickets):

            customer = customer_users[
                index % len(customer_users)
            ]

            agent = agent_users[
                index % len(agent_users)
            ]

            category = categories[
                index % len(categories)
            ]

            priority = priorities[
                index % len(priorities)
            ]

            ticket, created = Ticket.objects.get_or_create(
                subject=subject,
                customer=customer,
                defaults={
                    "description": (
                        f"The customer reported the following issue: "
                        f"{subject.lower()}. "
                        "Please investigate and provide assistance."
                    ),
                    "status": ticket_status,
                }
            )

            if not created:
                continue

            created_at = now - timedelta(
                days=1,
                hours=index
            )

            if ticket_status == Ticket.Status.OPEN:
                created_at = now - timedelta(minutes=20)

            Ticket.objects.filter(pk=ticket.pk).update(
                created_at=created_at
            )

            ticket.refresh_from_db()

            if ticket_status != Ticket.Status.OPEN:

                sla = SLA.objects.get(priority=priority)

                ticket.category = category
                ticket.priority = priority

                ticket.response_due_at = (
                    created_at
                    + timedelta(
                        minutes=sla.response_time_minutes
                    )
                )

                ticket.resolution_due_at = (
                    created_at
                    + timedelta(
                        minutes=sla.resolution_time_minutes
                    )
                )

            if ticket_status not in [
                Ticket.Status.OPEN,
                Ticket.Status.CLASSIFIED,
            ]:
                ticket.assigned_agent = agent

            if ticket_status in [
                Ticket.Status.ACKNOWLEDGED,
                Ticket.Status.IN_PROGRESS,
                Ticket.Status.ESCALATED,
                Ticket.Status.RESOLVED,
                Ticket.Status.CLOSED,
                Ticket.Status.REOPENED,
            ]:
                ticket.acknowledged_at = (
                    created_at + timedelta(minutes=10)
                )

            if ticket_status in [
                Ticket.Status.RESOLVED,
                Ticket.Status.CLOSED,
            ]:
                ticket.resolved_at = (
                    created_at + timedelta(minutes=60)
                )

            if ticket_status == Ticket.Status.CLOSED:
                ticket.closed_at = (
                    created_at + timedelta(minutes=90)
                )

            ticket.save()

            if ticket.assigned_agent:

                assignment = Assignment.objects.create(
                    ticket=ticket,
                    agent=agent,
                    assigned_by=lead,
                    ended_at=ticket.closed_at,
                )

                Assignment.objects.filter(
                    pk=assignment.pk
                ).update(
                    assigned_at=created_at + timedelta(minutes=5)
                )

            created_count += 1

            self.stdout.write(
                self.style.SUCCESS(
                    f"Created ticket: {subject}"
                )
            )

        self.stdout.write(
            self.style.SUCCESS(
                f"Total new demo tickets: {created_count}"
            )
        )
        demo_subjects = [
            subject for subject, ticket_status in demo_tickets
        ]

        seeded_tickets = Ticket.objects.filter(
            subject__in=demo_subjects
        )

        for ticket in seeded_tickets:

            if ticket.assigned_agent:

                Comment.objects.get_or_create(
                    ticket=ticket,
                    author=ticket.assigned_agent,
                    body="The support team is reviewing this request.",
                    is_internal=False,
                )

            if ticket.assigned_agent and ticket.status in [
                Ticket.Status.IN_PROGRESS,
                Ticket.Status.ESCALATED,
            ]:

                Comment.objects.get_or_create(
                    ticket=ticket,
                    author=ticket.assigned_agent,
                    body="Initial investigation completed. Further analysis is required.",
                    is_internal=True,
                )

            if ticket.status in [
                Ticket.Status.RESOLVED,
                Ticket.Status.CLOSED,
            ]:

                Comment.objects.get_or_create(
                    ticket=ticket,
                    author=ticket.assigned_agent,
                    body="Resolution: The reported issue has been resolved.",
                    is_internal=False,
                )

            if ticket.status == Ticket.Status.REOPENED:

                Comment.objects.get_or_create(
                    ticket=ticket,
                    author=ticket.customer,
                    body="The issue has returned. Please investigate again.",
                    is_internal=False,
                )

        ratings = [5, 4, 3, 5]

        feedback_messages = [
            "Excellent support and communication.",
            "The issue was resolved successfully.",
            "Helpful service, but the response could be faster.",
            "Very satisfied with the support received.",
        ]

        closed_tickets = seeded_tickets.filter(
            status=Ticket.Status.CLOSED
        ).order_by("id")

        for index, ticket in enumerate(closed_tickets):

            Survey.objects.get_or_create(
                ticket=ticket,
                defaults={
                    "customer": ticket.customer,
                    "rating": ratings[index % len(ratings)],
                    "feedback": feedback_messages[
                        index % len(feedback_messages)
                    ],
                }
            )

        self.stdout.write(
            self.style.SUCCESS(
                "Demo comments and surveys are ready."
            )
        )

        demo_articles = [
            (
                "How to submit a support ticket",
                "Sign in to OmniSupport, open the customer portal, "
                "create a new ticket, enter a clear subject and "
                "describe the issue in detail.",
                "General Inquiry",
            ),
            (
                "Understanding ticket statuses",
                "Tickets progress through different statuses as "
                "the support team investigates and resolves "
                "customer requests.",
                "General Inquiry",
            ),
            (
                "How to report a billing issue",
                "Create a support ticket describing the billing "
                "problem. Include relevant invoice information "
                "without sharing sensitive payment credentials.",
                "Billing",
            ),
            (
                "How to upload ticket attachments",
                "Open your ticket and upload a PNG, JPG, JPEG "
                "or PDF attachment. Each file must not exceed 5 MB.",
                "Technical Support",
            ),
            (
                "How to reopen a closed ticket",
                "If your issue returns after closure, submit "
                "a new reply on the closed ticket. OmniSupport "
                "will automatically reopen it.",
                "Service Request",
            ),
        ]

        for title, content, category_name in demo_articles:

            category = Category.objects.get(
                name=category_name
            )

            KBArticle.objects.get_or_create(
                title=title,
                defaults={
                    "content": content,
                    "category": category,
                    "author": lead,
                    "is_published": True,
                }
            )

        self.stdout.write(
            self.style.SUCCESS(
                "Demo knowledge articles are ready."
            )
        )

        self.stdout.write(
            self.style.SUCCESS(
                "OmniSupport demonstration data completed."
            )
        )