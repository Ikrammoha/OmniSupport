from rest_framework import serializers
from .models import KBArticle
from tickets.models import Category


class KBArticleSerializer(serializers.ModelSerializer):

    author_name = serializers.CharField(
        source="author.username",
        read_only=True
    )

    category_name = serializers.CharField(
        source="category.name",
        read_only=True
    )

    category = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.filter(is_active=True)
    )

    class Meta:
        model = KBArticle

        fields = [
            "id",
            "title",
            "content",
            "category",
            "category_name",
            "author",
            "author_name",
            "is_published",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "author",
            "is_published",
            "created_at",
            "updated_at",
        ]

    def validate_title(self, value):
        value = value.strip()

        if len(value) < 5:
            raise serializers.ValidationError(
                "Title must contain at least 5 characters."
            )

        return value

    def validate_content(self, value):
        value = value.strip()

        if len(value) < 20:
            raise serializers.ValidationError(
                "Content must contain at least 20 characters."
            )

        return value