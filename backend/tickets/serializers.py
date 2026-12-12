from .models import Survey
from accounts.models import User
from rest_framework import serializers
from .models import Category, Priority, SLA, Ticket, Comment, Attachment


class CategorySerializer(serializers.ModelSerializer):

    class Meta:
        model = Category
        fields = [
            "id",
            "name",
            "description",
            "is_active",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]


class PrioritySerializer(serializers.ModelSerializer):

    display_name = serializers.CharField(
        source="get_name_display",
        read_only=True
    )

    class Meta:
        model = Priority
        fields = [
            "id",
            "name",
            "display_name",
            "description",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]


class SLASerializer(serializers.ModelSerializer):

    priority_name = serializers.CharField(
        source="priority.get_name_display",
        read_only=True
    )

    class Meta:
        model = SLA
        fields = [
            "id",
            "priority",
            "priority_name",
            "response_time_minutes",
            "resolution_time_minutes",
            "is_active",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
        ]

    def validate(self, attrs):
        response_time = attrs.get(
            "response_time_minutes",
            getattr(self.instance, "response_time_minutes", None)
        )

        resolution_time = attrs.get(
            "resolution_time_minutes",
            getattr(self.instance, "resolution_time_minutes", None)
        )

        if response_time is not None and response_time <= 0:
            raise serializers.ValidationError({
                "response_time_minutes": "Must be greater than zero."
            })

        if resolution_time is not None and resolution_time <= 0:
            raise serializers.ValidationError({
                "resolution_time_minutes": "Must be greater than zero."
            })

        if (
            response_time is not None
            and resolution_time is not None
            and resolution_time < response_time
        ):
            raise serializers.ValidationError({
                "resolution_time_minutes":
                    "Resolution time cannot be shorter than response time."
            })

        return attrs

class TicketSerializer(serializers.ModelSerializer):

    customer_name = serializers.CharField(
        source="customer.username",
        read_only=True
    )

    category_name = serializers.CharField(
        source="category.name",
        read_only=True,
        default=None
    )

    priority_name = serializers.CharField(
        source="priority.get_name_display",
        read_only=True,
        default=None
    )

    agent_name = serializers.CharField(
        source="assigned_agent.username",
        read_only=True,
        default=None
    )

    status_display = serializers.CharField(
        source="get_status_display",
        read_only=True
    )
    response_breached = serializers.BooleanField(
        read_only=True
    )

    resolution_breached = serializers.BooleanField(
        read_only=True
    )

    sla_breached = serializers.BooleanField(
        read_only=True
    )

    class Meta:
        model = Ticket

        fields = [
            "id",
            "subject",
            "description",
            "customer",
            "customer_name",
            "category",
            "category_name",
            "priority",
            "priority_name",
            "assigned_agent",
            "agent_name",
            "status",
            "status_display",
            "response_due_at",
            "resolution_due_at",
            "response_breached",
            "resolution_breached",
            "sla_breached",
            "acknowledged_at",
            "resolved_at",
            "closed_at",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields

class TicketCreateSerializer(serializers.ModelSerializer):

    class Meta:
        model = Ticket

        fields = [
            "id",
            "subject",
            "description",
        ]

        read_only_fields = ["id"]

    def validate_subject(self, value):
        value = value.strip()

        if len(value) < 5:
            raise serializers.ValidationError(
                "Subject must contain at least 5 characters."
            )

        return value

    def validate_description(self, value):
        value = value.strip()

        if len(value) < 10:
            raise serializers.ValidationError(
                "Description must contain at least 10 characters."
            )

        return value

class TicketClassifySerializer(serializers.Serializer):

    category = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.filter(is_active=True)
    )

    priority = serializers.PrimaryKeyRelatedField(
        queryset=Priority.objects.all()
    )

    def validate_priority(self, value):

        if not SLA.objects.filter(
            priority=value,
            is_active=True
        ).exists():

            raise serializers.ValidationError(
                "This priority does not have an active SLA policy."
            )

        return value

class TicketAssignSerializer(serializers.Serializer):

    agent = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.filter(
            role=User.Role.AGENT,
            is_active=True
        )
    )

class CommentSerializer(serializers.ModelSerializer):

    author_name = serializers.CharField(
        source="author.username",
        read_only=True
    )

    class Meta:
        model = Comment

        fields = [
            "id",
            "ticket",
            "author",
            "author_name",
            "body",
            "is_internal",
            "created_at",
        ]

        read_only_fields = fields


class CommentCreateSerializer(serializers.ModelSerializer):

    class Meta:
        model = Comment

        fields = [
            "body",
            "is_internal",
        ]

    def validate_body(self, value):

        value = value.strip()

        if len(value) < 3:
            raise serializers.ValidationError(
                "Comment must contain at least 3 characters."
            )

        return value

    def validate(self, attrs):

        user = self.context["request"].user

        if (
            user.role == User.Role.CUSTOMER
            and attrs.get("is_internal", False)
        ):
            raise serializers.ValidationError({
                "is_internal": "Customers cannot create internal notes."
            })

        return attrs

class TicketResolveSerializer(serializers.Serializer):

    resolution = serializers.CharField(
        min_length=10,
        max_length=5000
    )

class AttachmentSerializer(serializers.ModelSerializer):

    uploaded_by_name = serializers.CharField(
        source="uploaded_by.username",
        read_only=True
    )

    class Meta:
        model = Attachment

        fields = [
            "id",
            "ticket",
            "uploaded_by",
            "uploaded_by_name",
            "original_name",
            "uploaded_at",
        ]

        read_only_fields = fields

class AttachmentUploadSerializer(serializers.Serializer):

    file = serializers.FileField(
        allow_empty_file=False
    )

    def validate_file(self, value):

        from pathlib import Path

        allowed_extensions = [
            ".png",
            ".jpg",
            ".jpeg",
            ".pdf",
        ]

        extension = Path(value.name).suffix.lower()

        if extension not in allowed_extensions:
            raise serializers.ValidationError(
                "Only PNG, JPG, JPEG and PDF files are allowed."
            )

        if value.size > 5 * 1024 * 1024:
            raise serializers.ValidationError(
                "File size cannot exceed 5 MB."
            )

        header = value.read(8)
        value.seek(0)

        signatures = {
            ".png": b"\x89PNG\r\n\x1a\n",
            ".jpg": b"\xff\xd8\xff",
            ".jpeg": b"\xff\xd8\xff",
            ".pdf": b"%PDF-",
        }

        if not header.startswith(signatures[extension]):
            raise serializers.ValidationError(
                "File content does not match its extension."
            )

        return value

class SurveySerializer(serializers.ModelSerializer):

    customer_name = serializers.CharField(
        source="customer.username",
        read_only=True
    )

    rating_display = serializers.CharField(
        source="get_rating_display",
        read_only=True
    )

    class Meta:
        model = Survey

        fields = [
            "id",
            "ticket",
            "customer",
            "customer_name",
            "rating",
            "rating_display",
            "feedback",
            "created_at",
        ]

        read_only_fields = fields


class SurveyCreateSerializer(serializers.Serializer):

    rating = serializers.ChoiceField(
        choices=Survey.Rating.choices
    )

    feedback = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=2000,
        default=""
    )