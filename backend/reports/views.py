from django.db.models import (
    Count,
    Avg,
    F,
    Q,
    ExpressionWrapper,
    DurationField,
)
from django.utils import timezone

from rest_framework.views import APIView
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema
from .serializers import ServiceMetricsSerializer

from accounts.permissions import IsTeamLeadOrAdmin
from tickets.models import Ticket, Survey


class ServiceMetricsView(APIView):

    permission_classes = [IsTeamLeadOrAdmin]

    @extend_schema(
        responses=ServiceMetricsSerializer
    )
    def get(self, request):

        tickets = Ticket.objects.all()
        now = timezone.now()

        total_tickets = tickets.count()

        resolved_tickets = tickets.filter(
            status=Ticket.Status.RESOLVED
        ).count()

        closed_tickets = tickets.filter(
            status=Ticket.Status.CLOSED
        ).count()

        active_tickets = tickets.exclude(
            status__in=[
                Ticket.Status.RESOLVED,
                Ticket.Status.CLOSED,
            ]
        ).count()

        escalated_tickets = tickets.filter(
            status=Ticket.Status.ESCALATED
        ).count()

        # SLA evaluation

        response_breach = (
            Q(acknowledged_at__gt=F("response_due_at")) |
            Q(
                acknowledged_at__isnull=True,
                response_due_at__lt=now
            )
        )

        resolution_breach = (
            Q(resolved_at__gt=F("resolution_due_at")) |
            Q(
                resolved_at__isnull=True,
                resolution_due_at__lt=now
            )
        )

        sla_tickets = tickets.filter(
            response_due_at__isnull=False,
            resolution_due_at__isnull=False
        )

        breached_tickets = sla_tickets.filter(
            response_breach | resolution_breach
        ).count()

        compliant_tickets = sla_tickets.filter(
            acknowledged_at__isnull=False,
            resolved_at__isnull=False,
            acknowledged_at__lte=F("response_due_at"),
            resolved_at__lte=F("resolution_due_at")
        ).count()

        evaluated_tickets = (
            breached_tickets + compliant_tickets
        )

        sla_compliance_rate = (
            round(
                compliant_tickets / evaluated_tickets * 100,
                2
            )
            if evaluated_tickets else None
        )

        # Average response time

        average_response = tickets.filter(
            acknowledged_at__isnull=False
        ).aggregate(
            average=Avg(
                ExpressionWrapper(
                    F("acknowledged_at") - F("created_at"),
                    output_field=DurationField()
                )
            )
        )["average"]

        # Average resolution time

        average_resolution = tickets.filter(
            resolved_at__isnull=False
        ).aggregate(
            average=Avg(
                ExpressionWrapper(
                    F("resolved_at") - F("created_at"),
                    output_field=DurationField()
                )
            )
        )["average"]

        # Customer satisfaction

        surveys = Survey.objects.all()

        average_rating = surveys.aggregate(
            average=Avg("rating")
        )["average"]

        # Ticket distributions

        tickets_by_status = list(
            tickets.values("status")
            .annotate(total=Count("id"))
            .order_by("status")
        )

        tickets_by_priority = list(
            tickets.values("priority__name")
            .annotate(total=Count("id"))
            .order_by("priority__name")
        )

        tickets_by_category = list(
            tickets.values("category__name")
            .annotate(total=Count("id"))
            .order_by("category__name")
        )

        return Response({

            "total_tickets": total_tickets,
            "active_tickets": active_tickets,
            "resolved_tickets": resolved_tickets,
            "closed_tickets": closed_tickets,
            "escalated_tickets": escalated_tickets,

            "sla": {
                "tickets_with_sla": sla_tickets.count(),
                "breached_tickets": breached_tickets,
                "compliant_tickets": compliant_tickets,
                "evaluated_tickets": evaluated_tickets,
                "compliance_rate": sla_compliance_rate,
            },

            "performance": {
                "average_response_minutes": (
                    round(
                        average_response.total_seconds() / 60,
                        2
                    )
                    if average_response is not None else None
                ),

                "average_resolution_minutes": (
                    round(
                        average_resolution.total_seconds() / 60,
                        2
                    )
                    if average_resolution is not None else None
                ),
            },

            "customer_satisfaction": {
                "total_surveys": surveys.count(),
                "average_rating": (
                    round(average_rating, 2)
                    if average_rating is not None else None
                ),
                "maximum_rating": 5,
            },

            "tickets_by_status": tickets_by_status,
            "tickets_by_priority": tickets_by_priority,
            "tickets_by_category": tickets_by_category,

        })