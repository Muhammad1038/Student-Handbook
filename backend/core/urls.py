from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from certification.views import PublicVerificationPageView

urlpatterns = [
    path('admin/', admin.site.urls),
    path('verify/', PublicVerificationPageView.as_view(), name='public-verify-page'),
    path('verify/<str:uuid_str>/', PublicVerificationPageView.as_view(), name='public-verify-page-uuid'),
    path('api/v1/auth/', include('accounts.urls')),
    path('api/v1/handbook/', include('handbook.urls')),
    path('api/v1/gamification/', include('gamification.urls')),
    path('api/v1/resources/', include('resources.urls')),
    path('api/v1/certification/', include('certification.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
