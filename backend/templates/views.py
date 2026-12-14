from rest_framework import generics
from rest_framework.permissions import AllowAny, IsAdminUser
from rest_framework.parsers import MultiPartParser, FormParser
from .models import ResumeTemplate, TemplateCategory
from .serializers import ResumeTemplateSerializer

class ResumeTemplateListView(generics.ListAPIView):
 serializer_class=ResumeTemplateSerializer; permission_classes=[AllowAny]
 def get_queryset(self): return ResumeTemplate.objects.filter(is_published=True).select_related('category').order_by('-is_top','-uploaded_at')
class AdminTemplateView(generics.ListCreateAPIView):
 serializer_class=ResumeTemplateSerializer; permission_classes=[IsAdminUser]; parser_classes=[MultiPartParser,FormParser]
 queryset=ResumeTemplate.objects.all().select_related('category').order_by('-uploaded_at')
 def perform_create(self,serializer):
  category_name=self.request.data.get('category_name') or 'General'
  category,_=TemplateCategory.objects.get_or_create(name=category_name)
  serializer.save(category=category)
class AdminTemplateDetailView(generics.RetrieveUpdateDestroyAPIView):
 serializer_class=ResumeTemplateSerializer; permission_classes=[IsAdminUser]; queryset=ResumeTemplate.objects.all()
