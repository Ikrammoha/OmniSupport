from rest_framework.test import APITestCase

from accounts.models import User
from tickets.models import Category
from knowledgebase.models import KBArticle


class KnowledgeBaseTests(APITestCase):

    @classmethod
    def setUpTestData(cls):

        cls.customer = User.objects.create_user(
            username="kb_customer",
            role=User.Role.CUSTOMER,
        )

        cls.agent = User.objects.create_user(
            username="kb_agent",
            role=User.Role.AGENT,
        )

        cls.lead = User.objects.create_user(
            username="kb_lead",
            role=User.Role.TEAM_LEAD,
        )

        cls.category = Category.objects.create(
            name="Technical Support"
        )

        cls.draft = KBArticle.objects.create(
            title="Draft support guide",
            content="This article is waiting for approval.",
            category=cls.category,
            author=cls.agent,
            is_published=False,
        )

        cls.published = KBArticle.objects.create(
            title="How to submit a ticket",
            content="Open the customer portal and create a support ticket.",
            category=cls.category,
            author=cls.agent,
            is_published=True,
        )

    def article_url(self, article):

        return f"/api/v1/articles/{article.pk}/"

    def test_customer_can_view_published_article(self):

        self.client.force_authenticate(user=self.customer)

        response = self.client.get(
            self.article_url(self.published)
        )

        self.assertEqual(response.status_code, 200)

    def test_customer_cannot_view_draft(self):

        self.client.force_authenticate(user=self.customer)

        response = self.client.get(
            self.article_url(self.draft)
        )

        self.assertEqual(response.status_code, 404)

    def test_customer_cannot_create_article(self):

        self.client.force_authenticate(user=self.customer)

        response = self.client.post(
            "/api/v1/articles/",
            {
                "title": "New support article",
                "content": "This is an unauthorized article creation attempt.",
                "category": self.category.pk,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 403)

    def test_agent_can_create_draft(self):

        self.client.force_authenticate(user=self.agent)

        response = self.client.post(
            "/api/v1/articles/",
            {
                "title": "New troubleshooting guide",
                "content": "Follow these instructions to report technical issues.",
                "category": self.category.pk,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)

        article = KBArticle.objects.get(
            pk=response.data["id"]
        )

        self.assertFalse(article.is_published)
        self.assertEqual(article.author, self.agent)

    def test_agent_cannot_publish_article(self):

        self.client.force_authenticate(user=self.agent)

        response = self.client.post(
            self.article_url(self.draft) + "publish/",
            {},
            format="json",
        )

        self.assertEqual(response.status_code, 403)

        self.draft.refresh_from_db()
        self.assertFalse(self.draft.is_published)

    def test_lead_can_publish_article(self):

        self.client.force_authenticate(user=self.lead)

        response = self.client.post(
            self.article_url(self.draft) + "publish/",
            {},
            format="json",
        )

        self.assertEqual(response.status_code, 200)

        self.draft.refresh_from_db()
        self.assertTrue(self.draft.is_published)

        self.client.force_authenticate(user=self.customer)

        response = self.client.get(
            self.article_url(self.draft)
        )

        self.assertEqual(response.status_code, 200)

    def test_agent_cannot_edit_published_article(self):

        self.client.force_authenticate(user=self.agent)

        response = self.client.patch(
            self.article_url(self.published),
            {"title": "Unauthorized article modification"},
            format="json",
        )

        self.assertEqual(response.status_code, 403)

    def test_article_search(self):

        self.client.force_authenticate(user=self.customer)

        response = self.client.get(
            "/api/v1/articles/?search=ticket"
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)

        self.assertEqual(
            response.data["results"][0]["id"],
            self.published.pk
        )
