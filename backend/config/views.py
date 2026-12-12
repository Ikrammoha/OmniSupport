from django.db import connection, DatabaseError
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework import status, serializers
from drf_spectacular.utils import extend_schema


class HealthSerializer(serializers.Serializer):
    status = serializers.CharField()
    database = serializers.CharField()


@extend_schema(
    responses={
        200: HealthSerializer,
        503: HealthSerializer,
    }
)
@api_view(["GET"])
@permission_classes([AllowAny])
def health_check(request):

    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            cursor.fetchone()

    except DatabaseError:
        return Response(
            {
                "status": "unhealthy",
                "database": "unavailable",
            },
            status=status.HTTP_503_SERVICE_UNAVAILABLE
        )

    return Response(
        {
            "status": "healthy",
            "database": "connected",
        },
        status=status.HTTP_200_OK
    )