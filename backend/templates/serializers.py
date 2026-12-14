
from rest_framework import serializers
from .models import ResumeTemplate


class ResumeTemplateSerializer(serializers.ModelSerializer):

    category_name = serializers.CharField(
        source="category.name",
        read_only=True
    )

    class Meta:
        model = ResumeTemplate
        fields = [
            "id",
            "title",
            "description",
            "category",
            "category_name",
            "template_file",
            "is_top",
            "is_published",
            "uploaded_at",
        ]

        read_only_fields = [
            "id",
            "uploaded_at",
            "is_top",
            "is_published",
        ]
