from rest_framework import serializers


class SLAMetricsSerializer(serializers.Serializer):
    tickets_with_sla = serializers.IntegerField()
    breached_tickets = serializers.IntegerField()
    compliant_tickets = serializers.IntegerField()
    evaluated_tickets = serializers.IntegerField()
    compliance_rate = serializers.FloatField(allow_null=True)


class PerformanceMetricsSerializer(serializers.Serializer):
    average_response_minutes = serializers.FloatField(
        allow_null=True
    )
    average_resolution_minutes = serializers.FloatField(
        allow_null=True
    )


class SatisfactionMetricsSerializer(serializers.Serializer):
    total_surveys = serializers.IntegerField()
    average_rating = serializers.FloatField(allow_null=True)
    maximum_rating = serializers.IntegerField()


class ServiceMetricsSerializer(serializers.Serializer):
    total_tickets = serializers.IntegerField()
    active_tickets = serializers.IntegerField()
    resolved_tickets = serializers.IntegerField()
    closed_tickets = serializers.IntegerField()
    escalated_tickets = serializers.IntegerField()

    sla = SLAMetricsSerializer()
    performance = PerformanceMetricsSerializer()
    customer_satisfaction = SatisfactionMetricsSerializer()

    tickets_by_status = serializers.ListField(
        child=serializers.DictField()
    )

    tickets_by_priority = serializers.ListField(
        child=serializers.DictField()
    )

    tickets_by_category = serializers.ListField(
        child=serializers.DictField()
    )