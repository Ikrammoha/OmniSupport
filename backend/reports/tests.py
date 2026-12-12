from datetime import timedelta

from django.utils import timezone
from rest_framework.test import APITestCase

from accounts.models import User
from tickets.models import Ticket, Survey


class ServiceMetricsTests(APITestCase):

    @classmethod
    def setUpTestData(cls):

        cls.customer = User.objects.create_user(
            username="reports_customer",
            role=User.Role.CUSTOMER,
        )

        cls.agent = User.objects.create_user(
            username="reports_agent",
            role=User.Role.AGENT,
        )

        cls.lead = User.objects.create_user(
            username="reports_lead",
            role=User.Role.TEAM_LEAD,
        )

        cls.admin = User.objects.create_user(
            username="reports_admin",
            role=User.Role.ADMIN,
        )

        now = timezone.now()

        cls.closed_ticket = Ticket.objects.create(
            subject="Resolved technical issue",
            description="The technical problem was successfully resolved.",
            customer=cls.customer,
            assigned_agent=cls.agent,
            status=Ticket.Status.CLOSED,
            response_due_at=now - timedelta(hours=2),
            resolution_due_at=now - timedelta(hours=1),
            acknowledged_at=now - timedelta(hours=3),
            resolved_at=now - timedelta(hours=2),
            closed_at=now - timedelta(minutes=30),
        )

        Ticket.objects.filter(
            pk=cls.closed_ticket.pk
        ).update(
            created_at=now - timedelta(hours=4)
        )

        cls.overdue_ticket = Ticket.objects.create(
            subject="Overdue technical issue",
            description="The support request requires urgent attention.",
            customer=cls.customer,
            status=Ticket.Status.ESCALATED,
            response_due_at=now - timedelta(hours=2),
            resolution_due_at=now - timedelta(hours=1),
        )

        Ticket.objects.filter(
            pk=cls.overdue_ticket.pk
        ).update(
            created_at=now - timedelta(hours=5)
        )

        Survey.objects.create(
            ticket=cls.closed_ticket,
            customer=cls.customer,
            rating=5,
            feedback="Excellent support.",
        )

        cls.url = "/api/v1/reports/service-metrics/"

    def test_customer_cannot_access_reports(self):

        self.client.force_authenticate(user=self.customer)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 403)

    def test_agent_cannot_access_reports(self):

        self.client.force_authenticate(user=self.agent)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 403)

    def test_team_lead_can_access_reports(self):

        self.client.force_authenticate(user=self.lead)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)

    def test_admin_can_access_reports(self):

        self.client.force_authenticate(user=self.admin)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)

    def test_ticket_statistics(self):

        self.client.force_authenticate(user=self.lead)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)

        self.assertEqual(response.data["total_tickets"], 2)
        self.assertEqual(response.data["active_tickets"], 1)
        self.assertEqual(response.data["closed_tickets"], 1)
        self.assertEqual(response.data["escalated_tickets"], 1)

    def test_sla_statistics(self):

        self.client.force_authenticate(user=self.lead)

        response = self.client.get(self.url)

        sla = response.data["sla"]

        self.assertEqual(sla["tickets_with_sla"], 2)
        self.assertEqual(sla["breached_tickets"], 1)
        self.assertEqual(sla["compliant_tickets"], 1)
        self.assertEqual(sla["compliance_rate"], 50.0)

    def test_customer_satisfaction_statistics(self):

        self.client.force_authenticate(user=self.lead)

        response = self.client.get(self.url)

        satisfaction = response.data["customer_satisfaction"]

        self.assertEqual(satisfaction["total_surveys"], 1)
        self.assertEqual(satisfaction["average_rating"], 5.0)

    def test_performance_statistics(self):

        self.client.force_authenticate(user=self.lead)

        response = self.client.get(self.url)

        performance = response.data["performance"]

        self.assertEqual(
            performance["average_response_minutes"], 60.0
        )

        self.assertEqual(
            performance["average_resolution_minutes"], 120.0
        )

    def test_empty_database_statistics(self):

        Ticket.objects.all().delete()

        self.client.force_authenticate(user=self.lead)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["total_tickets"], 0)
        self.assertIsNone(
            response.data["sla"]["compliance_rate"]
        )