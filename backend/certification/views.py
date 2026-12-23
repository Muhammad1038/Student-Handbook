import os
import uuid
from django.utils import timezone
from django.conf import settings
from django.http import FileResponse, Http404
from django.shortcuts import render, redirect
from django.views import View
from rest_framework import generics, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from .models import CertificateRequest, IssuedCertificate
from .serializers import (
    CertificateRequestSerializer, IssuedCertificateSerializer,
    PublicVerificationSerializer
)
from .services import generate_qr_code_image, generate_certificate_pdf, get_verify_base_url
from handbook.models import Module, StudentProgress
from accounts.models import StudentProfile

class RequestCertificateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        student = getattr(request.user, 'student_profile', None)
        if not student:
            return Response({'error': 'Student profile required.'}, status=status.HTTP_403_FORBIDDEN)

        # SECURITY RULE: Certificate CANNOT be issued on a Temporary ID!
        if student.id_type == StudentProfile.IdType.TEMP_ID:
            return Response({
                'error': 'Official Matriculation Number Required',
                'code': 'MATRIC_REQUIRED_FOR_CERTIFICATE',
                'detail': 'Certificates are official university credentials and cannot be issued under a Temporary ID. Please link your verified Northwest University Matriculation Number first.'
            }, status=status.HTTP_400_BAD_REQUEST)

        # STRICT GATING: Validate 100% completion
        total_modules = Module.objects.filter(is_published=True).count()
        completed_count = StudentProgress.objects.filter(student=student, is_completed=True).count()

        if total_modules == 0 or completed_count < total_modules:
            return Response({
                'error': 'Certificate request criteria not met.',
                'detail': f'You have completed {completed_count} of {total_modules} modules ({round((completed_count/total_modules)*100, 1) if total_modules > 0 else 0}%). 100% handbook completion with 70%+ quiz score is required.'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Check existing request
        req, created = CertificateRequest.objects.get_or_create(
            student=student,
            defaults={'status': CertificateRequest.Status.PENDING}
        )

        if not created and req.status == CertificateRequest.Status.REJECTED:
            req.status = CertificateRequest.Status.PENDING
            req.rejection_reason = ''
            req.requested_at = timezone.now()
            req.save()

        serializer = CertificateRequestSerializer(req)
        return Response({
            'message': 'Certificate request submitted successfully for Student Affairs clearance.',
            'request': serializer.data
        }, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)


class CertificateStatusView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        student = getattr(request.user, 'student_profile', None)
        if not student:
            return Response({'error': 'Student profile required.'}, status=status.HTTP_403_FORBIDDEN)

        cert_req = CertificateRequest.objects.filter(student=student).first()
        if not cert_req:
            return Response({
                'has_requested': False,
                'status': 'NOT_REQUESTED',
                'message': 'No certificate request submitted yet.'
            })

        issued = getattr(cert_req, 'issued_certificate', None)
        data = {
            'has_requested': True,
            'status': cert_req.status,
            'rejection_reason': cert_req.rejection_reason,
            'requested_at': cert_req.requested_at,
            'is_approved': cert_req.status == CertificateRequest.Status.APPROVED
        }

        if issued:
            data['certificate'] = IssuedCertificateSerializer(issued, context={'request': request}).data

        return Response(data)


class AdminApproveCertificateView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def post(self, request, request_id):
        try:
            cert_req = CertificateRequest.objects.select_related('student').get(id=request_id)
        except CertificateRequest.DoesNotExist:
            return Response({'error': 'Certificate request not found.'}, status=status.HTTP_404_NOT_FOUND)

        student = cert_req.student

        # Extra safety check
        if student.id_type != StudentProfile.IdType.MATRIC:
            return Response({
                'error': 'Cannot approve certificate for student without official Matriculation Number.'
            }, status=status.HTTP_400_BAD_REQUEST)

        ref_uuid = uuid.uuid4()

        # 1. Generate QR Code Image
        qr_buffer = generate_qr_code_image(ref_uuid, base_url=get_verify_base_url(request))
        qr_filename = f"qr_{ref_uuid}.png"
        qr_dir = os.path.join(settings.MEDIA_ROOT, 'certificates', 'qr_codes')
        os.makedirs(qr_dir, exist_ok=True)
        qr_path = os.path.join(qr_dir, qr_filename)
        with open(qr_path, 'wb') as f:
            f.write(qr_buffer.getvalue())

        # 2. Generate PDF Certificate
        rel_pdf_path = generate_certificate_pdf(student, ref_uuid, qr_path)

        # 3. Create or update IssuedCertificate record
        issued_cert, _ = IssuedCertificate.objects.update_or_create(
            request=cert_req,
            student=student,
            defaults={
                'reference_uuid': ref_uuid,
                'signatory_title': 'Dean, Student Affairs Division',
                'certificate_pdf': rel_pdf_path,
                'qr_code_image': f"certificates/qr_codes/{qr_filename}"
            }
        )

        # 4. Mark request approved
        cert_req.status = CertificateRequest.Status.APPROVED
        cert_req.reviewed_at = timezone.now()
        cert_req.reviewed_by = request.user
        cert_req.save()

        serializer = IssuedCertificateSerializer(issued_cert, context={'request': request})
        return Response({
            'message': f'Certificate successfully approved and issued for {student.full_name} ({student.identifier}).',
            'certificate': serializer.data
        }, status=status.HTTP_200_OK)


class PublicCertificateVerifyView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request, uuid_str):
        try:
            val_uuid = uuid.UUID(str(uuid_str).strip())
        except (ValueError, AttributeError):
            return Response({
                'is_valid': False,
                'status_label': 'INVALID_FORMAT',
                'message': 'The provided certificate identifier format is invalid.'
            }, status=status.HTTP_400_BAD_REQUEST)

        issued = IssuedCertificate.objects.select_related('student').filter(reference_uuid=val_uuid).first()

        if not issued:
            return Response({
                'reference_uuid': str(val_uuid),
                'is_valid': False,
                'status_label': 'NOT_FOUND',
                'message': 'No genuine certificate found matching this reference code in the Northwest University repository.'
            }, status=status.HTTP_404_NOT_FOUND)

        student = issued.student
        return Response({
            'reference_uuid': str(issued.reference_uuid),
            'is_valid': True,
            'status_label': 'OFFICIALLY_VERIFIED_GENUINE',
            'student_name': student.full_name,
            'identifier': student.identifier,
            'department': student.department,
            'signatory': issued.signatory_title,
            'issue_date': issued.issued_at,
            'verification_source': 'Northwest University, Kano Central Academic Registry'
        }, status=status.HTTP_200_OK)


class CertificateDownloadView(APIView):
    """
    Streams the authenticated student's approved certificate PDF with attachment headers.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        student = getattr(request.user, 'student_profile', None)
        if not student:
            return Response({'error': 'Student profile required.'}, status=status.HTTP_403_FORBIDDEN)

        issued = IssuedCertificate.objects.filter(student=student).order_by('-issued_at').first()
        if not issued or not issued.certificate_pdf or not os.path.exists(issued.certificate_pdf.path):
            raise Http404("Approved certificate PDF not found.")

        filename = f"HandbookNWU_Certificate_{student.identifier}.pdf"
        response = FileResponse(open(issued.certificate_pdf.path, 'rb'), content_type='application/pdf')
        response['Content-Disposition'] = f'attachment; filename="{filename}"'
        return response


class PublicVerificationPageView(View):
    """
    Zero-auth public HTML page rendered when a certificate QR code is scanned
    or opened in a browser at /verify/ or /verify/<uuid>/.
    """
    template_name = 'certification/verify.html'

    def get(self, request, uuid_str=None):
        query_param = request.GET.get('uuid', '').strip()
        if not uuid_str and query_param:
            return redirect('public-verify-page-uuid', uuid_str=query_param)

        raw_uuid = (uuid_str or '').strip()
        context = {'query_uuid': raw_uuid}

        if not raw_uuid:
            context['status_label'] = 'IDLE'
            return render(request, self.template_name, context)

        try:
            val_uuid = uuid.UUID(raw_uuid)
        except (ValueError, AttributeError):
            context['status_label'] = 'INVALID_FORMAT'
            return render(request, self.template_name, context, status=400)

        issued = IssuedCertificate.objects.select_related('student').filter(reference_uuid=val_uuid).first()
        if not issued:
            context['status_label'] = 'NOT_FOUND'
            return render(request, self.template_name, context, status=404)

        student = issued.student
        context.update({
            'status_label': 'GENUINE',
            'reference_uuid': str(issued.reference_uuid),
            'student_name': student.full_name,
            'identifier': student.identifier,
            'department': student.department,
            'issue_date': issued.issued_at,
            'signatory': issued.signatory_title,
        })
        return render(request, self.template_name, context)
