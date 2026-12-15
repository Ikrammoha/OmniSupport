from django.db.models import Case, When, Value, IntegerField
from django.db.models.functions import Lower

from rest_framework.generics import ListAPIView
from .models import User
from .serializers import AgentSerializer
from .permissions import IsTeamLeadOrAdmin
from rest_framework.generics import RetrieveAPIView
from rest_framework.permissions import IsAuthenticated
from .serializers import UserSerializer


class MeView(RetrieveAPIView):

    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user

class AgentListView(ListAPIView):

    serializer_class = AgentSerializer

    permission_classes = [IsTeamLeadOrAdmin]

    queryset = User.objects.filter(
        role=User.Role.AGENT,
        is_active=True
    ).order_by("username")

    search_fields = [
        "username",
        "first_name",
        "last_name",
    ]

    ordering_fields = [
        "username",
        "first_name",
        "last_name",
    ]

from rest_framework import status, viewsets, mixins
from rest_framework.generics import CreateAPIView
from rest_framework.permissions import AllowAny
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle

from .permissions import IsAdmin
from .serializers import (
    CustomerRegistrationSerializer,
    AdminUserCreateSerializer,
    AdminUserSerializer,
    AdminPasswordResetSerializer,
)


class RegistrationThrottle(AnonRateThrottle):
    scope = "registration"
    rate = "5/hour"


class CustomerRegistrationView(CreateAPIView):

    serializer_class = CustomerRegistrationSerializer
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [RegistrationThrottle]


class AdminUserViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):

    permission_classes = [IsAdmin]

    queryset = User.objects.annotate(
        role_order=Case(
            When(role=User.Role.ADMIN, then=Value(1)),
            When(role=User.Role.TEAM_LEAD, then=Value(2)),
            When(role=User.Role.AGENT, then=Value(3)),
            When(role=User.Role.CUSTOMER, then=Value(4)),
            default=Value(5),
            output_field=IntegerField(),
        )
    ).order_by("role_order", Lower("username"), "id")

    search_fields = [
        "username",
        "email",
        "first_name",
        "last_name",
    ]

    filterset_fields = ["role", "is_active"]

    ordering_fields = []

    def get_serializer_class(self):
        if self.action == "create":
            return AdminUserCreateSerializer

        if self.action == "reset_password":
            return AdminPasswordResetSerializer

        return AdminUserSerializer

    @action(
        detail=True,
        methods=["post"],
        url_path="reset-password",
    )
    def reset_password(self, request, pk=None):
        user = self.get_object()

        if user.role == User.Role.ADMIN:
            return Response(
                {
                    "detail":
                    "Administrator passwords cannot be reset here."
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = self.get_serializer(
            data=request.data,
            context={
                **self.get_serializer_context(),
                "target_user": user,
            },
        )

        serializer.is_valid(raise_exception=True)

        user.set_password(
            serializer.validated_data["password"]
        )

        user.save(update_fields=["password"])

        return Response({
            "detail": "Password reset successfully."
        })
