from django.urls import path
from .views import ServiceMetricsView

urlpatterns = [
    path(
        "reports/service-metrics/",
        ServiceMetricsView.as_view(),
        name="service-metrics"
    ),
]