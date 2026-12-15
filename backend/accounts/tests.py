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

from django.core.cache import cache


class AccountManagementTests(APITestCase):

    @classmethod
    def setUpTestData(cls):
        cls.admin = User.objects.create_user(
            username="management_admin",
            password="AdminTest!2026",
            role=User.Role.ADMIN,
        )

        cls.customer = User.objects.create_user(
            username="existing_customer",
            email="existing@example.com",
            password="CustomerTest!2026",
            role=User.Role.CUSTOMER,
        )

        cls.agent = User.objects.create_user(
            username="existing_agent",
            password="AgentTest!2026",
            role=User.Role.AGENT,
        )

        cls.lead = User.objects.create_user(
            username="existing_lead",
            password="LeaderTest!2026",
            role=User.Role.TEAM_LEAD,
        )

    def setUp(self):
        cache.clear()

        self.register_url = "/api/v1/auth/register/"
        self.users_url = "/api/v1/auth/users/"

        self.payload = {
            "username": "new_user",
            "email": "newuser@example.com",
            "first_name": "Demo",
            "last_name": "User",
            "password": "SecurePass!4829",
            "confirm_password": "SecurePass!4829",
        }

    def test_customer_registration(self):
        response = self.client.post(
            self.register_url,
            self.payload,
            format="json",
        )

        self.assertEqual(response.status_code, 201)

        user = User.objects.get(username="new_user")

        self.assertEqual(user.role, User.Role.CUSTOMER)
        self.assertTrue(user.check_password(self.payload["password"]))
        self.assertFalse(user.is_staff)
        self.assertFalse(user.is_superuser)
        self.assertNotIn("password", response.data)

        login = self.client.post(
            "/api/v1/auth/login/",
            {
                "username": user.username,
                "password": self.payload["password"],
            },
            format="json",
        )

        self.assertEqual(login.status_code, 200)
        self.assertIn("access", login.data)

    def test_public_registration_rejects_privileged_role(self):
        self.payload["role"] = User.Role.ADMIN

        response = self.client.post(
            self.register_url,
            self.payload,
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertFalse(
            User.objects.filter(username="new_user").exists()
        )

    def test_duplicate_username(self):
        self.payload["username"] = self.customer.username

        response = self.client.post(
            self.register_url,
            self.payload,
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_duplicate_email(self):
        self.payload["email"] = "EXISTING@example.com"

        response = self.client.post(
            self.register_url,
            self.payload,
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_password_mismatch(self):
        self.payload["confirm_password"] = "DifferentPassword!2026"

        response = self.client.post(
            self.register_url,
            self.payload,
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_weak_password(self):
        self.payload["password"] = "123"
        self.payload["confirm_password"] = "123"

        response = self.client.post(
            self.register_url,
            self.payload,
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_admin_creates_staff_accounts(self):
        self.client.force_authenticate(user=self.admin)

        for role in [User.Role.AGENT, User.Role.TEAM_LEAD]:
            with self.subTest(role=role):
                payload = {
                    **self.payload,
                    "username": f"new_{role.lower()}",
                    "email": f"{role.lower()}@example.com",
                    "role": role,
                }

                response = self.client.post(
                    self.users_url,
                    payload,
                    format="json",
                )

                self.assertEqual(response.status_code, 201)

                user = User.objects.get(
                    username=payload["username"]
                )

                self.assertEqual(user.role, role)
                self.assertTrue(
                    user.check_password(payload["password"])
                )

    def test_admin_cannot_create_another_admin(self):
        self.client.force_authenticate(user=self.admin)
        self.payload["role"] = User.Role.ADMIN

        response = self.client.post(
            self.users_url,
            self.payload,
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_non_admin_users_cannot_manage_accounts(self):
        for user in [self.customer, self.agent, self.lead]:
            with self.subTest(role=user.role):
                self.client.force_authenticate(user=user)

                response = self.client.get(self.users_url)
                self.assertEqual(response.status_code, 403)

                response = self.client.post(
                    self.users_url,
                    {**self.payload, "role": User.Role.AGENT},
                    format="json",
                )

                self.assertEqual(response.status_code, 403)

    def test_anonymous_user_cannot_list_accounts(self):
        response = self.client.get(self.users_url)
        self.assertEqual(response.status_code, 401)

    def test_admin_can_search_users(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.get(
            self.users_url,
            {"search": self.agent.username},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)

    def test_admin_can_deactivate_account(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.patch(
            f"{self.users_url}{self.agent.pk}/",
            {"is_active": False},
            format="json",
        )

        self.assertEqual(response.status_code, 200)

        self.agent.refresh_from_db()
        self.assertFalse(self.agent.is_active)

        self.client.force_authenticate(user=None)

        response = self.client.post(
            "/api/v1/auth/login/",
            {
                "username": self.agent.username,
                "password": "AgentTest!2026",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 401)

    def test_admin_can_reset_password(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.post(
            f"{self.users_url}{self.agent.pk}/reset-password/",
            {
                "password": "UpdatedPass!4829",
                "confirm_password": "UpdatedPass!4829",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200)

        self.agent.refresh_from_db()

        self.assertTrue(
            self.agent.check_password("UpdatedPass!4829")
        )

        self.assertFalse(
            self.agent.check_password("AgentTest!2026")
        )

    def test_admin_account_is_protected(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.patch(
            f"{self.users_url}{self.admin.pk}/",
            {"is_active": False},
            format="json",
        )

        self.assertEqual(response.status_code, 400)

        response = self.client.post(
            f"{self.users_url}{self.admin.pk}/reset-password/",
            {
                "password": "UpdatedPass!4829",
                "confirm_password": "UpdatedPass!4829",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 403)

        self.admin.refresh_from_db()
        self.assertTrue(self.admin.is_active)
