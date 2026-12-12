from rest_framework.routers import DefaultRouter

from .views import (
    CategoryViewSet,
    PriorityViewSet,
    SLAViewSet,
    TicketViewSet,
)

router = DefaultRouter()

router.register("categories", CategoryViewSet)
router.register("priorities", PriorityViewSet)
router.register("sla-policies", SLAViewSet)
router.register("tickets", TicketViewSet)

urlpatterns = router.urls