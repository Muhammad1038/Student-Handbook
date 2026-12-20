from django.urls import path
from .views import (
    RequestCertificateView, CertificateStatusView, CertificateDownloadView,
    AdminApproveCertificateView, PublicCertificateVerifyView
)

urlpatterns = [
    path('request/', RequestCertificateView.as_view(), name='certificate-request'),
    path('status/', CertificateStatusView.as_view(), name='certificate-status'),
    path('download/', CertificateDownloadView.as_view(), name='certificate-download'),
    path('admin/approve/<int:request_id>/', AdminApproveCertificateView.as_view(), name='admin-certificate-approve'),
    path('verify/<str:uuid_str>/', PublicCertificateVerifyView.as_view(), name='public-certificate-verify'),
]

