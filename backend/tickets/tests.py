from datetime import timedelta
from django.utils import timezone

from tickets.models import (
    Category,
    Priority,
    SLA,
    Assignment,
    Comment,
)
from django.core.files.uploadedfile import SimpleUploadedFile
from tickets.models import Survey
from tickets.serializers import AttachmentUploadSerializer
from rest_framework.test import APITestCase
from rest_framework import status

from accounts.models import User
from tickets.models import Ticket


class TicketTests(APITestCase):

    @classmethod
    def setUpTestData(cls):

        cls.customer = User.objects.create_user(
            username="test_customer",
            role=User.Role.CUSTOMER,
        )

        cls.other_customer = User.objects.create_user(
            username="other_customer",
            role=User.Role.CUSTOMER,
        )

        cls.agent = User.objects.create_user(
            username="test_agent",
            role=User.Role.AGENT,
        )

        cls.lead = User.objects.create_user(
            username="test_lead",
            role=User.Role.TEAM_LEAD,
        )

        cls.admin = User.objects.create_user(
            username="test_admin",
            role=User.Role.ADMIN,
        )

        cls.ticket = Ticket.objects.create(
            subject="Account access problem",
            description="The customer cannot access their account.",
            customer=cls.customer,
        )

        cls.other_ticket = Ticket.objects.create(
            subject="Billing problem",
            description="The customer received an incorrect invoice.",
            customer=cls.other_customer,
        )

    def test_customer_can_create_ticket(self):

        self.client.force_authenticate(user=self.customer)

        response = self.client.post(
            "/api/v1/tickets/",
            {
                "subject": "Unable to access dashboard",
                "description": "The dashboard is not loading correctly.",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED
        )

        ticket = Ticket.objects.get(pk=response.data["id"])

        self.assertEqual(ticket.customer, self.customer)
        self.assertEqual(ticket.status, Ticket.Status.OPEN)

    def test_invalid_ticket_creation(self):

        self.client.force_authenticate(user=self.customer)

        response = self.client.post(
            "/api/v1/tickets/",
            {
                "subject": "Hi",
                "description": "Bad",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )

        self.assertEqual(Ticket.objects.count(), 2)

    def test_agent_cannot_create_ticket(self):

        self.client.force_authenticate(user=self.agent)

        response = self.client.post(
            "/api/v1/tickets/",
            {
                "subject": "Unauthorized ticket",
                "description": "An agent attempts to create a customer ticket.",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN
        )

    def test_customer_can_view_own_ticket(self):

        self.client.force_authenticate(user=self.customer)

        response = self.client.get(
            f"/api/v1/tickets/{self.ticket.pk}/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK
        )

    def test_customer_cannot_view_other_ticket(self):

        self.client.force_authenticate(user=self.customer)

        response = self.client.get(
            f"/api/v1/tickets/{self.other_ticket.pk}/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_404_NOT_FOUND
        )

    def test_customer_lists_only_own_tickets(self):

        self.client.force_authenticate(user=self.customer)

        response = self.client.get("/api/v1/tickets/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(
            response.data["results"][0]["id"],
            self.ticket.pk
        )

    def test_agent_cannot_view_unassigned_ticket(self):

        self.client.force_authenticate(user=self.agent)

        response = self.client.get(
            f"/api/v1/tickets/{self.ticket.pk}/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_404_NOT_FOUND
        )

    def test_agent_can_view_assigned_ticket(self):

        self.ticket.assigned_agent = self.agent
        self.ticket.status = Ticket.Status.ASSIGNED
        self.ticket.save()

        self.client.force_authenticate(user=self.agent)

        response = self.client.get(
            f"/api/v1/tickets/{self.ticket.pk}/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK
        )

    def test_team_lead_can_view_all_tickets(self):

        self.client.force_authenticate(user=self.lead)

        response = self.client.get("/api/v1/tickets/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 2)

    def test_admin_can_view_all_tickets(self):

        self.client.force_authenticate(user=self.admin)

        response = self.client.get("/api/v1/tickets/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 2)

    def test_unauthenticated_ticket_access(self):

        response = self.client.get("/api/v1/tickets/")

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED
        )

class TicketWorkflowTests(APITestCase):

    @classmethod
    def setUpTestData(cls):

        cls.customer = User.objects.create_user(
            username="workflow_customer",
            role=User.Role.CUSTOMER,
        )

        cls.agent = User.objects.create_user(
            username="workflow_agent",
            role=User.Role.AGENT,
        )

        cls.lead = User.objects.create_user(
            username="workflow_lead",
            role=User.Role.TEAM_LEAD,
        )

        cls.category = Category.objects.create(
            name="Technical Support"
        )

        cls.priority = Priority.objects.create(
            name=Priority.Level.HIGH
        )

        cls.sla = SLA.objects.create(
            priority=cls.priority,
            response_time_minutes=60,
            resolution_time_minutes=480,
        )

        cls.ticket = Ticket.objects.create(
            subject="Dashboard connection problem",
            description="The customer cannot connect to the dashboard.",
            customer=cls.customer,
        )

    def perform_action(self, user, action, data=None):

        self.client.force_authenticate(user=user)

        return self.client.post(
            f"/api/v1/tickets/{self.ticket.pk}/{action}/",
            data or {},
            format="json",
        )

    def assert_ticket_status(self, expected_status):

        self.ticket.refresh_from_db()

        self.assertEqual(
            self.ticket.status,
            expected_status
        )

    def test_complete_ticket_workflow(self):

        # 1. Classify
        response = self.perform_action(
            self.lead,
            "classify",
            {
                "category": self.category.pk,
                "priority": self.priority.pk,
            }
        )

        self.assertEqual(response.status_code, 200)
        self.assert_ticket_status(Ticket.Status.CLASSIFIED)

        self.assertEqual(
            self.ticket.response_due_at,
            self.ticket.created_at + timedelta(minutes=60)
        )

        self.assertEqual(
            self.ticket.resolution_due_at,
            self.ticket.created_at + timedelta(minutes=480)
        )

        # 2. Assign
        response = self.perform_action(
            self.lead,
            "assign",
            {"agent": self.agent.pk}
        )

        self.assertEqual(response.status_code, 200)
        self.assert_ticket_status(Ticket.Status.ASSIGNED)
        self.assertEqual(self.ticket.assigned_agent, self.agent)

        self.assertTrue(
            Assignment.objects.filter(
                ticket=self.ticket,
                agent=self.agent,
                ended_at__isnull=True,
            ).exists()
        )

        # 3. Acknowledge
        response = self.perform_action(
            self.agent,
            "acknowledge"
        )

        self.assertEqual(response.status_code, 200)
        self.assert_ticket_status(Ticket.Status.ACKNOWLEDGED)
        self.assertIsNotNone(self.ticket.acknowledged_at)

        # 4. Start work
        response = self.perform_action(
            self.agent,
            "start-work"
        )

        self.assertEqual(response.status_code, 200)
        self.assert_ticket_status(Ticket.Status.IN_PROGRESS)

        # 5. Resolve
        response = self.perform_action(
            self.agent,
            "resolve",
            {
                "resolution": (
                    "The dashboard connection problem has been fixed."
                )
            }
        )

        self.assertEqual(response.status_code, 200)
        self.assert_ticket_status(Ticket.Status.RESOLVED)
        self.assertIsNotNone(self.ticket.resolved_at)

        # 6. Close
        response = self.perform_action(
            self.customer,
            "close"
        )

        self.assertEqual(response.status_code, 200)
        self.assert_ticket_status(Ticket.Status.CLOSED)
        self.assertIsNotNone(self.ticket.closed_at)

        self.assertFalse(
            Assignment.objects.filter(
                ticket=self.ticket,
                ended_at__isnull=True,
            ).exists()
        )

        # 7. Reopen through customer reply
        response = self.perform_action(
            self.customer,
            "comments",
            {
                "body": "The dashboard problem has returned.",
                "is_internal": False,
            }
        )

        self.assertEqual(response.status_code, 201)
        self.assert_ticket_status(Ticket.Status.REOPENED)

        self.assertIsNone(self.ticket.closed_at)
        self.assertIsNone(self.ticket.resolved_at)

        self.assertTrue(
            Assignment.objects.filter(
                ticket=self.ticket,
                agent=self.agent,
                ended_at__isnull=True,
            ).exists()
        )

    def test_customer_cannot_classify_ticket(self):

        response = self.perform_action(
            self.customer,
            "classify",
            {
                "category": self.category.pk,
                "priority": self.priority.pk,
            }
        )

        self.assertEqual(response.status_code, 403)
        self.assert_ticket_status(Ticket.Status.OPEN)

    def test_cannot_close_unresolved_ticket(self):

        response = self.perform_action(
            self.customer,
            "close"
        )

        self.assertEqual(response.status_code, 400)
        self.assert_ticket_status(Ticket.Status.OPEN)

    def test_overdue_ticket_can_be_escalated(self):

        self.ticket.status = Ticket.Status.CLASSIFIED
        self.ticket.category = self.category
        self.ticket.priority = self.priority

        self.ticket.response_due_at = (
            timezone.now() - timedelta(hours=1)
        )

        self.ticket.resolution_due_at = (
            timezone.now() + timedelta(hours=5)
        )

        self.ticket.save()

        self.assertTrue(self.ticket.sla_breached)

        response = self.perform_action(
            self.lead,
            "escalate"
        )

        self.assertEqual(response.status_code, 200)
        self.assert_ticket_status(Ticket.Status.ESCALATED)

        self.assertTrue(
            Comment.objects.filter(
                ticket=self.ticket,
                is_internal=True,
            ).exists()
        )

    def test_ticket_without_breach_cannot_escalate(self):

        self.ticket.status = Ticket.Status.CLASSIFIED
        self.ticket.category = self.category
        self.ticket.priority = self.priority

        self.ticket.response_due_at = (
            timezone.now() + timedelta(hours=1)
        )

        self.ticket.resolution_due_at = (
            timezone.now() + timedelta(hours=8)
        )

        self.ticket.save()

        response = self.perform_action(
            self.lead,
            "escalate"
        )

        self.assertEqual(response.status_code, 400)
        self.assert_ticket_status(Ticket.Status.CLASSIFIED)    

class TicketCommunicationTests(APITestCase):

    @classmethod
    def setUpTestData(cls):

        cls.customer = User.objects.create_user(
            username="communication_customer",
            role=User.Role.CUSTOMER,
        )

        cls.agent = User.objects.create_user(
            username="communication_agent",
            role=User.Role.AGENT,
        )

        cls.ticket = Ticket.objects.create(
            subject="Application support request",
            description="The customer needs technical assistance.",
            customer=cls.customer,
            assigned_agent=cls.agent,
            status=Ticket.Status.IN_PROGRESS,
        )

        cls.public_comment = Comment.objects.create(
            ticket=cls.ticket,
            author=cls.agent,
            body="We are investigating your request.",
            is_internal=False,
        )

        cls.internal_comment = Comment.objects.create(
            ticket=cls.ticket,
            author=cls.agent,
            body="Internal technical investigation.",
            is_internal=True,
        )

    def ticket_url(self, action):

        return f"/api/v1/tickets/{self.ticket.pk}/{action}/"


    def test_customer_cannot_view_internal_notes(self):

        self.client.force_authenticate(user=self.customer)

        response = self.client.get(
            self.ticket_url("comments")
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)

        self.assertFalse(
            response.data["results"][0]["is_internal"]
        )

    def test_agent_can_view_internal_notes(self):

        self.client.force_authenticate(user=self.agent)

        response = self.client.get(
            self.ticket_url("comments")
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 2)

    def test_customer_cannot_create_internal_note(self):

        self.client.force_authenticate(user=self.customer)

        response = self.client.post(
            self.ticket_url("comments"),
            {
                "body": "Unauthorized internal note.",
                "is_internal": True,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

        self.assertEqual(
            Comment.objects.filter(ticket=self.ticket).count(),
            2
        )

    def test_invalid_attachment_extension(self):

        uploaded_file = SimpleUploadedFile(
            "malicious.exe",
            b"invalid file content",
        )

        serializer = AttachmentUploadSerializer(
            data={"file": uploaded_file}
        )

        self.assertFalse(serializer.is_valid())

    def test_fake_png_attachment(self):

        uploaded_file = SimpleUploadedFile(
            "fake.png",
            b"This is not a PNG image.",
            content_type="image/png",
        )

        serializer = AttachmentUploadSerializer(
            data={"file": uploaded_file}
        )

        self.assertFalse(serializer.is_valid())

    def test_survey_requires_closed_ticket(self):

        self.client.force_authenticate(user=self.customer)

        response = self.client.post(
            self.ticket_url("survey"),
            {
                "rating": 5,
                "feedback": "Excellent service.",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_customer_can_submit_survey(self):

        self.ticket.status = Ticket.Status.CLOSED
        self.ticket.save()

        self.client.force_authenticate(user=self.customer)

        response = self.client.post(
            self.ticket_url("survey"),
            {
                "rating": 5,
                "feedback": "Excellent customer support.",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)

        survey = Survey.objects.get(ticket=self.ticket)

        self.assertEqual(survey.rating, 5)
        self.assertEqual(survey.customer, self.customer)

    def test_duplicate_survey_is_rejected(self):

        self.ticket.status = Ticket.Status.CLOSED
        self.ticket.save()

        Survey.objects.create(
            ticket=self.ticket,
            customer=self.customer,
            rating=4,
            feedback="Good service.",
        )

        self.client.force_authenticate(user=self.customer)

        response = self.client.post(
            self.ticket_url("survey"),
            {
                "rating": 5,
                "feedback": "Second survey attempt.",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

        self.assertEqual(
            Survey.objects.filter(ticket=self.ticket).count(),
            1
        )
class SettingsPermissionTests(APITestCase):

    @classmethod
    def setUpTestData(cls):

        cls.admin = User.objects.create_user(
            username="settings_admin",
            role=User.Role.ADMIN,
        )

        cls.lead = User.objects.create_user(
            username="settings_lead",
            role=User.Role.TEAM_LEAD,
        )

        cls.agent = User.objects.create_user(
            username="settings_agent",
            role=User.Role.AGENT,
        )

        cls.customer = User.objects.create_user(
            username="settings_customer",
            role=User.Role.CUSTOMER,
        )

        cls.category = Category.objects.create(
            name="Technical Support",
            description="Technical issues",
        )

        cls.priority = Priority.objects.create(
            name=Priority.Name.LOW
            if hasattr(Priority, "Name")
            else "LOW",
            description="Minor issues",
        )

        cls.sla = SLA.objects.create(
            priority=cls.priority,
            response_time_minutes=480,
            resolution_time_minutes=2880,
        )

    def test_admin_can_create_category(self):

        self.client.force_authenticate(user=self.admin)

        response = self.client.post(
            "/api/v1/categories/",
            {
                "name": "Network Support",
                "description": "Network issues",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )

        self.assertTrue(
            Category.objects.filter(
                name="Network Support"
            ).exists()
        )

    def test_admin_can_update_category(self):

        self.client.force_authenticate(user=self.admin)

        response = self.client.patch(
            f"/api/v1/categories/{self.category.id}/",
            {"name": "IT Support"},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.category.refresh_from_db()
        self.assertEqual(self.category.name, "IT Support")

    def test_admin_can_update_priority(self):

        self.client.force_authenticate(user=self.admin)

        response = self.client.patch(
            f"/api/v1/priorities/{self.priority.id}/",
            {"description": "Updated priority description"},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.priority.refresh_from_db()

        self.assertEqual(
            self.priority.description,
            "Updated priority description",
        )

    def test_admin_can_update_sla(self):

        self.client.force_authenticate(user=self.admin)

        response = self.client.patch(
            f"/api/v1/sla-policies/{self.sla.id}/",
            {"response_time_minutes": 360},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.sla.refresh_from_db()

        self.assertEqual(
            self.sla.response_time_minutes,
            360,
        )

    def test_non_admin_users_cannot_create_category(self):

        for user in [self.lead, self.agent, self.customer]:

            with self.subTest(role=user.role):

                self.client.force_authenticate(user=user)

                response = self.client.post(
                    "/api/v1/categories/",
                    {"name": "Unauthorized Category"},
                    format="json",
                )

                self.assertEqual(
                    response.status_code,
                    status.HTTP_403_FORBIDDEN,
                )

        self.assertFalse(
            Category.objects.filter(
                name="Unauthorized Category"
            ).exists()
        )

    def test_non_admin_users_cannot_update_category(self):

        for user in [self.lead, self.agent, self.customer]:

            with self.subTest(role=user.role):

                self.client.force_authenticate(user=user)

                response = self.client.patch(
                    f"/api/v1/categories/{self.category.id}/",
                    {"name": "Unauthorized Change"},
                    format="json",
                )

                self.assertEqual(
                    response.status_code,
                    status.HTTP_403_FORBIDDEN,
                )

        self.category.refresh_from_db()

        self.assertEqual(
            self.category.name,
            "Technical Support",
        )

    def test_non_admin_users_cannot_update_priority(self):

        for user in [self.lead, self.agent, self.customer]:

            with self.subTest(role=user.role):

                self.client.force_authenticate(user=user)

                response = self.client.patch(
                    f"/api/v1/priorities/{self.priority.id}/",
                    {"description": "Unauthorized Change"},
                    format="json",
                )

                self.assertEqual(
                    response.status_code,
                    status.HTTP_403_FORBIDDEN,
                )

        self.priority.refresh_from_db()

        self.assertEqual(
            self.priority.description,
            "Minor issues",
        )

    def test_non_admin_users_cannot_update_sla(self):

        for user in [self.lead, self.agent, self.customer]:

            with self.subTest(role=user.role):

                self.client.force_authenticate(user=user)

                response = self.client.patch(
                    f"/api/v1/sla-policies/{self.sla.id}/",
                    {"response_time_minutes": 60},
                    format="json",
                )

                self.assertEqual(
                    response.status_code,
                    status.HTTP_403_FORBIDDEN,
                )

        self.sla.refresh_from_db()

        self.assertEqual(
            self.sla.response_time_minutes,
            480,
        )

    def test_invalid_sla_duration_is_rejected(self):

        self.client.force_authenticate(user=self.admin)

        response = self.client.patch(
            f"/api/v1/sla-policies/{self.sla.id}/",
            {
                "response_time_minutes": 360,
                "resolution_time_minutes": 120,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        self.sla.refresh_from_db()

        self.assertEqual(
            self.sla.response_time_minutes,
            480,
        )

        self.assertEqual(
            self.sla.resolution_time_minutes,
            2880,
        )

    def test_zero_sla_duration_is_rejected(self):

        self.client.force_authenticate(user=self.admin)

        response = self.client.patch(
            f"/api/v1/sla-policies/{self.sla.id}/",
            {"response_time_minutes": 0},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        self.sla.refresh_from_db()

        self.assertEqual(
            self.sla.response_time_minutes,
            480,
        )