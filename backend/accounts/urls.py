from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import RegisterView, CustomTokenObtainPairView, StudentProfileView, UpgradeMatricView

urlpatterns = [
    path('register/', RegisterView.as_view(), name='student-register'),
    path('login/', CustomTokenObtainPairView.as_view(), name='student-login'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token-refresh'),
    path('profile/', StudentProfileView.as_view(), name='student-profile'),
    path('upgrade-matric/', UpgradeMatricView.as_view(), name='upgrade-matric'),
]
