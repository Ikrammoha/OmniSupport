from django.http import FileResponse
from django.shortcuts import get_object_or_404
from rest_framework.parsers import MultiPartParser, FormParser
from pathlib import Path
from accounts.permissions import IsSupportAgent
from django.utils import timezone
from datetime import timedelta
from django.db import transaction
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from accounts.permissions import IsTeamLeadOrAdmin
from rest_framework import viewsets, mixins
from rest_framework.permissions import IsAuthenticated, SAFE_METHODS

from accounts.permissions import IsAdmin, IsSupportStaff, IsCustomer
from accounts.models import User
from rest_framework.response import Response
from rest_framework import status
from .models import Survey

from .serializers import (
    SurveySerializer,
    SurveyCreateSerializer,
)

from .models import Category, Priority, SLA, Ticket, Assignment, Comment, Attachment

from .serializers import (
    CategorySerializer,
    PrioritySerializer,
    SLASerializer,
    TicketSerializer,
    TicketCreateSerializer,
    TicketClassifySerializer,
    TicketAssignSerializer,
    CommentSerializer,
    CommentCreateSerializer,
    TicketResolveSerializer,
    AttachmentSerializer,
    AttachmentUploadSerializer,
)


class SettingsViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet
):

    def get_permissions(self):

        if self.request.method in SAFE_METHODS:
            return [IsAuthenticated()]

        return [IsAdmin()]
    
class CategoryViewSet(SettingsViewSet):

    queryset = Category.objects.all()
    serializer_class = CategorySerializer

    search_fields = ["name", "description"]
    filterset_fields = ["is_active"]
    ordering_fields = ["name", "created_at"]

    def get_queryset(self):
        queryset = super().get_queryset()

        if self.request.user.role == "CUSTOMER":
            queryset = queryset.filter(is_active=True)

        return queryset


class PriorityViewSet(SettingsViewSet):

    queryset = Priority.objects.all().order_by("id")
    serializer_class = PrioritySerializer

    search_fields = ["name", "description"]
    ordering_fields = ["name", "created_at"]


class SLAViewSet(SettingsViewSet):

    queryset = SLA.objects.select_related("priority").order_by("id")
    serializer_class = SLASerializer

    filterset_fields = ["priority", "is_active"]
    ordering_fields = [
        "response_time_minutes",
        "resolution_time_minutes",
        "created_at",
    ]

    def get_permissions(self):
        if self.request.method in SAFE_METHODS:
            return [IsSupportStaff()]

        return [IsAdmin()]

class TicketViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    viewsets.GenericViewSet
):

    queryset = Ticket.objects.select_related(
        "customer",
        "category",
        "priority",
        "assigned_agent"
    )

    serializer_class = TicketSerializer

    search_fields = ["subject", "description"]

    filterset_fields = [
        "status",
        "category",
        "priority",
        "assigned_agent",
    ]

    ordering_fields = [
        "created_at",
        "updated_at",
        "response_due_at",
        "resolution_due_at",
    ]

    def get_permissions(self):

        if self.action in ["create", "close"]:
            return [IsCustomer()]

        if self.action in ["classify", "assign", "escalate"]:
            return [IsTeamLeadOrAdmin()]

        if self.action in [
            "acknowledge",
            "start_work",
            "resolve"
        ]:
            return [IsSupportAgent()]

        return [IsAuthenticated()]

    def get_serializer_class(self):
        if self.action == "create":
            return TicketCreateSerializer

        return TicketSerializer

    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user

        if not user.is_authenticated:
            return queryset.none()

        if user.role == User.Role.CUSTOMER:
            return queryset.filter(customer=user)

        if user.role == User.Role.AGENT:
            return queryset.filter(assigned_agent=user)

        if user.role in [
            User.Role.TEAM_LEAD,
            User.Role.ADMIN
        ]:
            return queryset

        return queryset.none()

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        ticket = serializer.save(
            customer=request.user
        )

        return Response(
            TicketSerializer(ticket).data,
            status=status.HTTP_201_CREATED
        )
    @action(detail=True, methods=["post"])
    @transaction.atomic
    def classify(self, request, pk=None):

        ticket = self.get_queryset().select_for_update(
            of=("self",)
        ).filter(pk=pk).first()

        if ticket is None:
            return Response(
                {"detail": "Ticket not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if ticket.status != Ticket.Status.OPEN:
            raise ValidationError({
                "status": "Only open tickets can be classified."
            })

        serializer = TicketClassifySerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        category = serializer.validated_data["category"]
        priority = serializer.validated_data["priority"]

        sla = SLA.objects.filter(
            priority=priority,
            is_active=True
        ).first()

        if sla is None:
            raise ValidationError({
                "priority": "No active SLA policy found."
            })

        ticket.category = category
        ticket.priority = priority

        ticket.response_due_at = (
            ticket.created_at
            + timedelta(minutes=sla.response_time_minutes)
        )

        ticket.resolution_due_at = (
            ticket.created_at
            + timedelta(minutes=sla.resolution_time_minutes)
        )

        ticket.status = Ticket.Status.CLASSIFIED

        ticket.save()

        return Response(
            TicketSerializer(ticket).data,
            status=status.HTTP_200_OK
        )      

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def assign(self, request, pk=None):

        ticket = self.get_queryset().select_for_update(
            of=("self",)
        ).filter(pk=pk).first()

        if ticket is None:
            return Response(
                {"detail": "Ticket not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if ticket.status not in [
            Ticket.Status.CLASSIFIED,
            Ticket.Status.ASSIGNED,
            Ticket.Status.ESCALATED,
            Ticket.Status.REOPENED,
        ]:
            raise ValidationError({
                "status": "This ticket cannot be assigned in its current status."
            })

        serializer = TicketAssignSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        agent = serializer.validated_data["agent"]

        if ticket.assigned_agent_id == agent.id:
            raise ValidationError({
                "agent": "This ticket is already assigned to this agent."
            })

        Assignment.objects.filter(
            ticket=ticket,
            ended_at__isnull=True
        ).update(
            ended_at=timezone.now()
        )

        Assignment.objects.create(
            ticket=ticket,
            agent=agent,
            assigned_by=request.user
        )

        ticket.assigned_agent = agent

        if ticket.status != Ticket.Status.ESCALATED:

            if ticket.acknowledged_at is not None:
                ticket.status = Ticket.Status.ACKNOWLEDGED

            else:
                ticket.status = Ticket.Status.ASSIGNED

        ticket.save()

        return Response(
            TicketSerializer(ticket).data,
            status=status.HTTP_200_OK
        )

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def acknowledge(self, request, pk=None):

        ticket = self.get_queryset().select_for_update(
            of=("self",)
        ).filter(pk=pk).first()

        if ticket is None:
            return Response(
                {"detail": "Ticket not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if ticket.status not in [
            Ticket.Status.ASSIGNED,
            Ticket.Status.ESCALATED,
        ]:
            raise ValidationError({
                "status": "Only assigned or escalated tickets can be acknowledged."
            })

        if ticket.acknowledged_at is not None:
            raise ValidationError({
                "status": "This ticket has already been acknowledged."
            })

        if ticket.status != Ticket.Status.ESCALATED:
            ticket.status = Ticket.Status.ACKNOWLEDGED

        ticket.acknowledged_at = timezone.now()
        ticket.save()

        return Response(
            TicketSerializer(ticket).data,
            status=status.HTTP_200_OK
        )

    @action(detail=True, methods=["post"], url_path="start-work")
    @transaction.atomic
    def start_work(self, request, pk=None):

        ticket = self.get_queryset().select_for_update(
            of=("self",)
        ).filter(pk=pk).first()

        if ticket is None:
            return Response(
                {"detail": "Ticket not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if ticket.status not in [
            Ticket.Status.ACKNOWLEDGED,
            Ticket.Status.REOPENED,
            Ticket.Status.ESCALATED,
        ]:
            raise ValidationError({
                "status": "This ticket cannot be started in its current status."
            })

        if ticket.acknowledged_at is None:
            raise ValidationError({
                "status": "The ticket must be acknowledged before starting work."
            })

        if ticket.status != Ticket.Status.ESCALATED:
            ticket.status = Ticket.Status.IN_PROGRESS

        ticket.save()

        return Response(
            TicketSerializer(ticket).data,
            status=status.HTTP_200_OK
        )

    @action(detail=True, methods=["get", "post"])
    @transaction.atomic
    def comments(self, request, pk=None):

        ticket = self.get_queryset().select_for_update(
            of=("self",)
        ).filter(pk=pk).first()

        if ticket is None:
            return Response(
                {"detail": "Ticket not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if request.method == "GET":

            comments = Comment.objects.filter(
                ticket=ticket
            ).select_related("author")

            if request.user.role == User.Role.CUSTOMER:
                comments = comments.filter(is_internal=False)

            page = self.paginate_queryset(comments)

            if page is not None:
                return self.get_paginated_response(
                    CommentSerializer(page, many=True).data
                )

            return Response(
                CommentSerializer(comments, many=True).data
            )

        serializer = CommentCreateSerializer(
            data=request.data,
            context={"request": request}
        )

        serializer.is_valid(raise_exception=True)

        comment = serializer.save(
            ticket=ticket,
            author=request.user
        )

        if (
            request.user.role == User.Role.CUSTOMER
            and ticket.status == Ticket.Status.CLOSED
        ):

            Comment.objects.create(
                ticket=ticket,
                author=request.user,
                body=(
                    "Ticket reopened. "
                    f"Previous resolution: {ticket.resolved_at}. "
                    f"Previous closure: {ticket.closed_at}. "
                    "Original SLA deadlines retained."
                ),
                is_internal=True
            )

            ticket.status = Ticket.Status.REOPENED
            ticket.closed_at = None
            ticket.resolved_at = None

            if ticket.assigned_agent and (
                not ticket.assigned_agent.is_active
                or ticket.assigned_agent.role != User.Role.AGENT
            ):
                ticket.assigned_agent = None

            ticket.save()

            if ticket.assigned_agent:
                Assignment.objects.get_or_create(
                    ticket=ticket,
                    ended_at=None,
                    defaults={
                        "agent": ticket.assigned_agent,
                        "assigned_by": request.user
                    }
                )

            Comment.objects.create(
                ticket=ticket,
                author=request.user,
                body="Ticket reopened following a new customer reply.",
                is_internal=False
            )

        return Response(
            CommentSerializer(comment).data,
            status=status.HTTP_201_CREATED
        )
    @action(detail=True, methods=["post"])
    @transaction.atomic
    def escalate(self, request, pk=None):

        ticket = self.get_queryset().select_for_update(
            of=("self",)
        ).filter(pk=pk).first()

        if ticket is None:
            return Response(
                {"detail": "Ticket not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if ticket.status not in [
            Ticket.Status.CLASSIFIED,
            Ticket.Status.ASSIGNED,
            Ticket.Status.ACKNOWLEDGED,
            Ticket.Status.IN_PROGRESS,
            Ticket.Status.REOPENED,
        ]:
            raise ValidationError({
                "status": "This ticket cannot be escalated in its current status."
            })

        if not ticket.sla_breached:
            raise ValidationError({
                "status": "Only tickets with an SLA breach can be escalated."
            })

        ticket.status = Ticket.Status.ESCALATED
        ticket.save()

        Comment.objects.create(
            ticket=ticket,
            author=request.user,
            body="Ticket escalated due to an SLA breach.",
            is_internal=True
        )

        return Response(
            TicketSerializer(ticket).data,
            status=status.HTTP_200_OK
        )
    @action(detail=True, methods=["post"])
    @transaction.atomic
    def resolve(self, request, pk=None):

        ticket = self.get_queryset().select_for_update(
            of=("self",)
        ).filter(pk=pk).first()

        if ticket is None:
            return Response(
                {"detail": "Ticket not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if ticket.status not in [
            Ticket.Status.IN_PROGRESS,
            Ticket.Status.ESCALATED,
        ]:
            raise ValidationError({
                "status": "Only in-progress or escalated tickets can be resolved."
            })

        if ticket.acknowledged_at is None:
            raise ValidationError(
                "You must acknowledge the ticket before resolving it."
            )

        serializer = TicketResolveSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        resolution = serializer.validated_data["resolution"]

        ticket.status = Ticket.Status.RESOLVED
        ticket.resolved_at = timezone.now()

        ticket.save()

        Comment.objects.create(
            ticket=ticket,
            author=request.user,
            body=f"Resolution: {resolution}",
            is_internal=False
        )

        return Response(
            TicketSerializer(ticket).data,
            status=status.HTTP_200_OK
        )

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def close(self, request, pk=None):

        ticket = self.get_queryset().select_for_update(
            of=("self",)
        ).filter(pk=pk).first()

        if ticket is None:
            return Response(
                {"detail": "Ticket not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if ticket.status != Ticket.Status.RESOLVED:
            raise ValidationError({
                "status": "Only resolved tickets can be closed."
            })

        ticket.status = Ticket.Status.CLOSED
        ticket.closed_at = timezone.now()

        ticket.save()

        Assignment.objects.filter(
            ticket=ticket,
            ended_at__isnull=True
        ).update(
            ended_at=ticket.closed_at
        )

        Comment.objects.create(
            ticket=ticket,
            author=request.user,
            body="Customer confirmed the resolution and closed the ticket.",
            is_internal=False
        )

        return Response(
            TicketSerializer(ticket).data,
            status=status.HTTP_200_OK
        )

    @action(
        detail=True,
        methods=["get", "post"],
        parser_classes=[MultiPartParser, FormParser]
    )
    def attachments(self, request, pk=None):

        ticket = self.get_object()

        if request.method == "GET":

            attachments = Attachment.objects.filter(
                ticket=ticket
            ).select_related("uploaded_by").order_by("-uploaded_at")

            page = self.paginate_queryset(attachments)

            if page is not None:
                return self.get_paginated_response(
                    AttachmentSerializer(page, many=True).data
                )

            return Response(
                AttachmentSerializer(attachments, many=True).data
            )

        serializer = AttachmentUploadSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        uploaded_file = serializer.validated_data["file"]

        attachment = Attachment.objects.create(
            ticket=ticket,
            uploaded_by=request.user,
            file=uploaded_file,
            original_name=Path(uploaded_file.name).name
        )

        return Response(
            AttachmentSerializer(attachment).data,
            status=status.HTTP_201_CREATED
        )

    @action(
        detail=True,
        methods=["get"],
        url_path=r"attachments/(?P<attachment_id>\d+)/download"
    )
    def download_attachment(
        self, request, pk=None, attachment_id=None
    ):

        ticket = self.get_object()

        attachment = get_object_or_404(
            Attachment,
            id=attachment_id,
            ticket=ticket
        )

        try:
            file = attachment.file.open("rb")

        except FileNotFoundError:
            return Response(
                {"detail": "Attachment file not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        response = FileResponse(
            file,
            as_attachment=True,
            filename=attachment.original_name,
            content_type="application/octet-stream"
        )

        response["X-Content-Type-Options"] = "nosniff"
        response["Cache-Control"] = "private, no-store"

        return response

    @action(detail=True, methods=["get", "post"])
    @transaction.atomic
    def survey(self, request, pk=None):

        ticket = self.get_queryset().select_for_update(
            of=("self",)
        ).filter(pk=pk).first()

        if ticket is None:
            return Response(
                {"detail": "Ticket not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if request.method == "GET":

            survey = Survey.objects.filter(
                ticket=ticket
            ).select_related("customer").first()

            if survey is None:
                return Response(
                    {"detail": "No survey submitted yet."},
                    status=status.HTTP_404_NOT_FOUND
                )

            return Response(
                SurveySerializer(survey).data
            )

        if request.user.role != User.Role.CUSTOMER:
            return Response(
                {"detail": "Only customers can submit surveys."},
                status=status.HTTP_403_FORBIDDEN
            )

        if ticket.status != Ticket.Status.CLOSED:
            raise ValidationError(
                "Feedback can only be submitted for closed tickets."
            )

        if Survey.objects.filter(ticket=ticket).exists():
            raise ValidationError(
                "A survey has already been submitted for this ticket."
            )

        serializer = SurveyCreateSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        survey = Survey.objects.create(
            ticket=ticket,
            customer=request.user,
            **serializer.validated_data
        )

        return Response(
            SurveySerializer(survey).data,
            status=status.HTTP_201_CREATED
        )