from django.urls import path
from .views import ResumeUploadView, AnalyzeResumeView, ResumeHistoryView, ResumeDocumentView, CareerWorkbookView
urlpatterns=[path('',ResumeUploadView.as_view()),path('build-docx/',ResumeDocumentView.as_view()),path('build-xlsx/',CareerWorkbookView.as_view()),path('<int:resume_id>/analyze/',AnalyzeResumeView.as_view()),path('<int:resume_id>/analysis/',ResumeHistoryView.as_view())]
