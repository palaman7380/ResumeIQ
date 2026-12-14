from django.urls import path
from .views import CareerChatView, ImproveResumeView
urlpatterns=[
    path('chat/',CareerChatView.as_view(),name='career-chat'),
    path(
    "improve-resume/",
    ImproveResumeView.as_view(),
    name="improve-resume"
),
             
    ]
