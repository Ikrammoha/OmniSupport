from django.db.models import Q
from rest_framework import viewsets, mixins, status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response

from accounts.models import User
from accounts.permissions import (
    IsSupportStaff,
    IsTeamLeadOrAdmin,
)

from .models import KBArticle
from .serializers import KBArticleSerializer


class KBArticleViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet
):

    queryset = KBArticle.objects.select_related(
        "category",
        "author"
    )

    serializer_class = KBArticleSerializer

    search_fields = [
        "title",
        "content",
        "category__name",
    ]

    filterset_fields = [
        "category",
        "is_published",
    ]

    ordering_fields = [
        "title",
        "created_at",
        "updated_at",
    ]

    def get_permissions(self):

        if self.action in ["publish", "unpublish"]:
            return [IsTeamLeadOrAdmin()]

        if self.action in [
            "create",
            "update",
            "partial_update"
        ]:
            return [IsSupportStaff()]

        return [IsAuthenticated()]

    def get_queryset(self):

        user = self.request.user
        queryset = super().get_queryset()

        if not user.is_authenticated:
            return queryset.none()

        if user.role == User.Role.CUSTOMER:
            return queryset.filter(is_published=True)

        if user.role == User.Role.AGENT:
            return queryset.filter(
                Q(is_published=True) |
                Q(author=user)
            )

        return queryset

    def perform_create(self, serializer):

        serializer.save(
            author=self.request.user,
            is_published=False
        )

    def perform_update(self, serializer):

        article = serializer.instance
        user = self.request.user

        if user.role == User.Role.AGENT:

            if article.author != user:
                raise PermissionDenied(
                    "You can only edit your own articles."
                )

            if article.is_published:
                raise PermissionDenied(
                    "You cannot edit published articles."
                )

        serializer.save()

    @action(detail=True, methods=["post"])
    def publish(self, request, pk=None):

        article = self.get_object()

        article.is_published = True
        article.save()

        return Response(
            self.get_serializer(article).data,
            status=status.HTTP_200_OK
        )

    @action(detail=True, methods=["post"])
    def unpublish(self, request, pk=None):

        article = self.get_object()

        article.is_published = False
        article.save()

        return Response(
            self.get_serializer(article).data,
            status=status.HTTP_200_OK
        )