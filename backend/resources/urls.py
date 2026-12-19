from django.urls import path
from .views import (
    DepartmentListView, CourseListView,
    PastQuestionListView, PastQuestionDownloadView,
    CurriculumDocumentListView
)

urlpatterns = [
    path('departments/', DepartmentListView.as_view(), name='department-list'),
    path('courses/', CourseListView.as_view(), name='course-list'),
    path('past-questions/', PastQuestionListView.as_view(), name='past-question-list'),
    path('past-questions/<int:pk>/download/', PastQuestionDownloadView.as_view(), name='past-question-download'),
    path('curricula/', CurriculumDocumentListView.as_view(), name='curriculum-list'),
]

