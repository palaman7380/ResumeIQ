from django.contrib import admin
from .models import TemplateCategory, ResumeTemplate


@admin.register(TemplateCategory)
class TemplateCategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "created_at")


@admin.register(ResumeTemplate)
class ResumeTemplateAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "category",
        "is_top",
        "is_published",
        "uploaded_at",
    )

    list_filter = ("category", "is_top", "is_published")

    search_fields = ("title", "description")