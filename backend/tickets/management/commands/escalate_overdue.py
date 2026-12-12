from django.core.management.base import BaseCommand
from django.db import transaction
from django.db.models import Q
from django.utils import timezone

from tickets.models import Ticket, Comment
from accounts.models import User


class Command(BaseCommand):

    help = "Automatically escalate tickets with SLA breaches"

    @transaction.atomic
    def handle(self, *args, **options):

        system_user = User.objects.filter(
            role=User.Role.ADMIN,
            is_active=True
        ).order_by("id").first()

        if system_user is None:
            self.stderr.write(
                "No active administrator account found."
            )
            return

        now = timezone.now()

        tickets = Ticket.objects.select_for_update().filter(
            status__in=[
                Ticket.Status.CLASSIFIED,
                Ticket.Status.ASSIGNED,
                Ticket.Status.ACKNOWLEDGED,
                Ticket.Status.IN_PROGRESS,
                Ticket.Status.REOPENED,
            ]
        ).filter(
            Q(response_due_at__lt=now)
            | Q(resolution_due_at__lt=now)
        )

        escalated_count = 0

        for ticket in tickets:

            if not ticket.sla_breached:
                continue

            ticket.status = Ticket.Status.ESCALATED
            ticket.save()

            Comment.objects.create(
                ticket=ticket,
                author=system_user,
                body="Ticket automatically escalated due to an SLA breach.",
                is_internal=True
            )

            escalated_count += 1

            self.stdout.write(
                f"Ticket #{ticket.id} escalated."
            )

        self.stdout.write(
            self.style.SUCCESS(
                f"Total tickets escalated: {escalated_count}"
            )
        )