from django.db import models

class TemplateCategory(models.Model):
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class ResumeTemplate(models.Model):

    category = models.ForeignKey(
        TemplateCategory,
        on_delete=models.CASCADE,
        related_name="templates"
    )

    title = models.CharField(max_length=200)

    description = models.TextField()

    template_file = models.FileField(
        upload_to="resume_templates/"
    )

    is_top = models.BooleanField(default=False)

    is_published = models.BooleanField(default=False)

    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title