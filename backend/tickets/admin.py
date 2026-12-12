from django.contrib import admin
from .models import (
    Category,
    Priority,
    SLA,
    Ticket,
    Assignment,
    Comment,
    Attachment,
    Survey
)

admin.site.register(Category)
admin.site.register(Priority)
admin.site.register(SLA)
admin.site.register(Ticket)
admin.site.register(Assignment)
admin.site.register(Comment)
admin.site.register(Attachment)
admin.site.register(Survey)