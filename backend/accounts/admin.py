from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User


@admin.register(User)
class CustomUserAdmin(UserAdmin):

    list_display = (
        "username",
        "email",
        "role",
        "is_staff",
        "is_active",
    )

    list_filter = UserAdmin.list_filter + ("role",)

    fieldsets = UserAdmin.fieldsets + (
        ("OmniSupport Role", {"fields": ("role",)}),
    )

    add_fieldsets = UserAdmin.add_fieldsets + (
        ("OmniSupport Role", {"fields": ("role",)}),
    )