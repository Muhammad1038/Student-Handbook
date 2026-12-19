from django.urls import path
from .views import BadgeListView, PointTransactionListView, LeaderboardView

urlpatterns = [
    path('badges/', BadgeListView.as_view(), name='badge-list'),
    path('points/history/', PointTransactionListView.as_view(), name='points-history'),
    path('leaderboard/', LeaderboardView.as_view(), name='leaderboard'),
]

