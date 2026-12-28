from django.contrib import admin
from django.db.models import Count, Q
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from certification.views import PublicVerificationPageView

admin.site.site_header = "HandbookNWU • Student Affairs Administration"
admin.site.site_title = "HandbookNWU Admin"
admin.site.index_title = "Student Affairs & Faculty of Computing Dashboard"

_original_admin_index = admin.site.index


def _handbook_admin_index(request, extra_context=None):
    from accounts.models import StudentProfile
    from handbook.models import Module
    from resources.models import PastQuestion, CurriculumDocument
    from certification.models import IssuedCertificate

    total_modules = Module.objects.filter(is_published=True).count()
    total_students = StudentProfile.objects.count()
    matric_students = StudentProfile.objects.filter(id_type=StudentProfile.IdType.MATRIC).count()
    fresh_students = StudentProfile.objects.filter(id_type=StudentProfile.IdType.TEMP_ID).count()

    completed_students = 0
    if total_modules > 0:
        completed_students = (
            StudentProfile.objects.annotate(
                done_count=Count('progress', filter=Q(progress__is_completed=True))
            )
            .filter(done_count__gte=total_modules)
            .count()
        )

    kpis = {
        'total_students': total_students,
        'matric_students': matric_students,
        'fresh_students': fresh_students,
        'completed_students': completed_students,
        'issued_certificates': IssuedCertificate.objects.count(),
        'total_modules': total_modules,
        'total_past_questions': PastQuestion.objects.count(),
        'total_curricula': CurriculumDocument.objects.count(),
    }

    ctx = dict(extra_context or {})
    ctx['nwu_kpis'] = kpis
    return _original_admin_index(request, extra_context=ctx)


admin.site.index = _handbook_admin_index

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
