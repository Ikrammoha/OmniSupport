from rest_framework.routers import DefaultRouter
from .views import KBArticleViewSet

router = DefaultRouter()

router.register(
    "articles",
    KBArticleViewSet,
    basename="article"
)

urlpatterns = router.urls