from django.urls import reverse
from rest_framework.test import APITestCase
from rest_framework import status

from accounts.models import User


class AuthenticationTests(APITestCase):

    @classmethod
    def setUpTestData(cls):

        cls.password = "OmniTest!2026"

        cls.customer = User.objects.create_user(
            username="test_customer",
            password=cls.password,
            role=User.Role.CUSTOMER,
        )

        cls.agent = User.objects.create_user(
            username="test_agent",
            password=cls.password,
            role=User.Role.AGENT,
        )

        cls.lead = User.objects.create_user(
            username="test_lead",
            password=cls.password,
            role=User.Role.TEAM_LEAD,
        )

        cls.admin = User.objects.create_user(
            username="test_admin",
            password=cls.password,
            role=User.Role.ADMIN,
        )

    def test_successful_login(self):

        response = self.client.post(
            "/api/v1/auth/login/",
            {
                "username": self.customer.username,
                "password": self.password,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK
        )

        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)

    def test_invalid_password(self):

        response = self.client.post(
            "/api/v1/auth/login/",
            {
                "username": self.customer.username,
                "password": "wrong-password",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED
        )

    def test_authenticated_profile(self):

        self.client.force_authenticate(user=self.customer)

        response = self.client.get("/api/v1/auth/me/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["username"], "test_customer")
        self.assertEqual(response.data["role"], User.Role.CUSTOMER)

    def test_unauthenticated_profile(self):

        response = self.client.get("/api/v1/auth/me/")

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED
        )

    def test_customer_cannot_list_agents(self):

        self.client.force_authenticate(user=self.customer)

        response = self.client.get("/api/v1/auth/agents/")

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN
        )

    def test_team_lead_can_list_agents(self):

        self.client.force_authenticate(user=self.lead)

        response = self.client.get("/api/v1/auth/agents/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)

    def test_admin_can_list_agents(self):

        self.client.force_authenticate(user=self.admin)

        response = self.client.get("/api/v1/auth/agents/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)