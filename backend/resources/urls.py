from django.urls import path
from .views import (
    DepartmentListView, CourseListView,
    PastQuestionListView, PastQuestionPreviewView, PastQuestionDownloadView,
    CurriculumDocumentListView, CurriculumPreviewView, CurriculumDownloadView
)

urlpatterns = [
    path('departments/', DepartmentListView.as_view(), name='department-list'),
    path('courses/', CourseListView.as_view(), name='course-list'),
    path('past-questions/', PastQuestionListView.as_view(), name='past-question-list'),
    path('past-questions/<int:pk>/preview/', PastQuestionPreviewView.as_view(), name='past-question-preview'),
    path('past-questions/<int:pk>/download/', PastQuestionDownloadView.as_view(), name='past-question-download'),
    path('curricula/', CurriculumDocumentListView.as_view(), name='curriculum-list'),
    path('curricula/<int:pk>/preview/', CurriculumPreviewView.as_view(), name='curriculum-preview'),
    path('curricula/<int:pk>/download/', CurriculumDownloadView.as_view(), name='curriculum-download'),
]

