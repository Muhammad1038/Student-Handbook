import os
import uuid
from django.contrib import admin, messages
from django.utils import timezone
from django.conf import settings
from .models import CertificateRequest, IssuedCertificate
from .services import generate_qr_code_image, generate_certificate_pdf, get_verify_base_url
from accounts.models import StudentProfile
from handbook.models import Module, StudentProgress


@admin.action(description="Approve selected requests & Generate Certificates")
def approve_certificate_requests(modeladmin, request, queryset):
    approved_count = 0
    skipped = []
    total_modules = Module.objects.filter(is_published=True).count()

    for cert_req in queryset.filter(status=CertificateRequest.Status.PENDING).select_related('student'):
        student = cert_req.student

        if student.id_type != StudentProfile.IdType.MATRIC:
            skipped.append(f"{student.identifier} (Temporary ID - Matric required)")
            continue

        completed_count = StudentProgress.objects.filter(student=student, is_completed=True).count()
        if total_modules == 0 or completed_count < total_modules:
            skipped.append(f"{student.identifier} ({completed_count}/{total_modules} modules completed)")
            continue

        ref_uuid = uuid.uuid4()

        # Generate QR
        qr_buffer = generate_qr_code_image(ref_uuid, base_url=get_verify_base_url(request))
        qr_filename = f"qr_{ref_uuid}.png"
        qr_dir = os.path.join(settings.MEDIA_ROOT, 'certificates', 'qr_codes')
        os.makedirs(qr_dir, exist_ok=True)
        qr_path = os.path.join(qr_dir, qr_filename)
        with open(qr_path, 'wb') as f:
            f.write(qr_buffer.getvalue())

        # Generate PDF
        rel_pdf_path = generate_certificate_pdf(student, ref_uuid, qr_path)

        # Issue
        IssuedCertificate.objects.update_or_create(
            request=cert_req,
            student=student,
            defaults={
                'reference_uuid': ref_uuid,
                'signatory_title': 'Dean, Student Affairs Division',
                'certificate_pdf': rel_pdf_path,
                'qr_code_image': f"certificates/qr_codes/{qr_filename}"
            }
        )

        cert_req.status = CertificateRequest.Status.APPROVED
        cert_req.rejection_reason = ''
        cert_req.reviewed_at = timezone.now()
        cert_req.reviewed_by = request.user
        cert_req.save()
        approved_count += 1

    if approved_count:
        modeladmin.message_user(
            request,
            f"Successfully approved and generated {approved_count} official certificates with QR codes.",
            level=messages.SUCCESS
        )
    if skipped:
        modeladmin.message_user(
            request,
            "Skipped ineligible requests: " + "; ".join(skipped),
            level=messages.WARNING
        )


@admin.action(description="Reject selected pending certificate requests")
def reject_certificate_requests(modeladmin, request, queryset):
    updated = 0
    for cert_req in queryset.filter(status=CertificateRequest.Status.PENDING):
        cert_req.status = CertificateRequest.Status.REJECTED
        if not cert_req.rejection_reason:
            cert_req.rejection_reason = "Rejected by Student Affairs during review. Please contact Student Affairs for details."
        cert_req.reviewed_at = timezone.now()
        cert_req.reviewed_by = request.user
        cert_req.save()
        updated += 1

    modeladmin.message_user(
        request,
        f"Rejected {updated} pending certificate request(s).",
        level=messages.INFO
    )


@admin.register(CertificateRequest)
class CertificateRequestAdmin(admin.ModelAdmin):
    list_display = ('student', 'status', 'requested_at', 'reviewed_at', 'reviewed_by')
    list_filter = ('status',)
    search_fields = ('student__identifier', 'student__full_name')
    actions = [approve_certificate_requests, reject_certificate_requests]


@admin.register(IssuedCertificate)
class IssuedCertificateAdmin(admin.ModelAdmin):
    list_display = ('reference_uuid', 'student', 'signatory_title', 'issued_at')
    search_fields = ('reference_uuid', 'student__identifier', 'student__full_name')
