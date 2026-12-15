from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)

from .views import (
    MeView,
    AgentListView,
    CustomerRegistrationView,
    AdminUserViewSet,
)


router = DefaultRouter()
router.register(
    "users",
    AdminUserViewSet,
    basename="admin-user",
)


urlpatterns = [
    path("login/", TokenObtainPairView.as_view(), name="login"),
    path("refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("me/", MeView.as_view(), name="me"),
    path("agents/", AgentListView.as_view(), name="agent-list"),
    path(
        "register/",
        CustomerRegistrationView.as_view(),
        name="customer-register",
    ),
    path("", include(router.urls)),
]
