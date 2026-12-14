from django.urls import path
from .views import ResumeTemplateListView,AdminTemplateView,AdminTemplateDetailView
urlpatterns=[path('',ResumeTemplateListView.as_view()),path('manage/',AdminTemplateView.as_view()),path('manage/<int:pk>/',AdminTemplateDetailView.as_view())]
