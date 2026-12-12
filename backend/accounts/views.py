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