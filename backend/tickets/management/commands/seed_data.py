from django.core.management.base import BaseCommand
from django.db import transaction
from tickets.models import Category, Priority, SLA


class Command(BaseCommand):

    help = "Create initial OmniSupport sample data"

    @transaction.atomic
    def handle(self, *args, **options):

        categories = [
            ("Technical Support", "Software and technical problems"),
            ("Account Access", "Login and password issues"),
            ("Billing", "Payment and invoice issues"),
            ("Service Request", "Requests for services"),
            ("General Inquiry", "General customer questions"),
            ("Bug Report", "Software errors and defects"),
        ]

        for name, description in categories:
            Category.objects.get_or_create(
                name=name,
                defaults={"description": description}
            )

        policies = [
            ("LOW", 480, 2880),
            ("MEDIUM", 240, 1440),
            ("HIGH", 60, 480),
            ("CRITICAL", 15, 120),
        ]

        for name, response_time, resolution_time in policies:

            priority, created = Priority.objects.get_or_create(
                name=name
            )

            SLA.objects.get_or_create(
                priority=priority,
                defaults={
                    "response_time_minutes": response_time,
                    "resolution_time_minutes": resolution_time,
                }
            )

        self.stdout.write(
            self.style.SUCCESS(
                "OmniSupport seed data created successfully!"
            )
        )