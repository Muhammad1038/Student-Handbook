from django.urls import path
from .views import (
    ModuleListView, ModuleDetailView,
    QuizDetailView, QuizAnswerCheckView, QuizSubmitView, ProgressSummaryView
)

urlpatterns = [
    path('modules/', ModuleListView.as_view(), name='module-list'),
    path('modules/<int:id>/', ModuleDetailView.as_view(), name='module-detail'),
    path('modules/<int:module_id>/quiz/', QuizDetailView.as_view(), name='quiz-detail'),
    path('modules/<int:module_id>/quiz/check-answer/', QuizAnswerCheckView.as_view(), name='quiz-check-answer'),
    path('modules/<int:module_id>/quiz/submit/', QuizSubmitView.as_view(), name='quiz-submit'),
    path('progress/', ProgressSummaryView.as_view(), name='progress-summary'),
]

