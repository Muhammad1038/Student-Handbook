from rest_framework import serializers
from .models import CertificateRequest, IssuedCertificate
from .services import get_verify_base_url

class CertificateRequestSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.full_name', read_only=True)
    student_identifier = serializers.CharField(source='student.identifier', read_only=True)
    department = serializers.CharField(source='student.department', read_only=True)

    class Meta:
        model = CertificateRequest
        fields = [
            'id', 'student_name', 'student_identifier', 'department',
            'status', 'rejection_reason', 'requested_at', 'reviewed_at'
        ]


class IssuedCertificateSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.full_name', read_only=True)
    student_identifier = serializers.CharField(source='student.identifier', read_only=True)
    department = serializers.CharField(source='student.department', read_only=True)
    certificate_pdf_url = serializers.SerializerMethodField()
    qr_code_url = serializers.SerializerMethodField()
    verify_url = serializers.SerializerMethodField()

    class Meta:
        model = IssuedCertificate
        fields = [
            'id', 'reference_uuid', 'student_name', 'student_identifier', 'department',
            'signatory_title', 'issued_at', 'certificate_pdf_url', 'qr_code_url', 'verify_url'
        ]

    def get_certificate_pdf_url(self, obj):
        request = self.context.get('request')
        if obj.certificate_pdf:
            return request.build_absolute_uri(obj.certificate_pdf.url) if request else obj.certificate_pdf.url
        return None

    def get_qr_code_url(self, obj):
        request = self.context.get('request')
        if obj.qr_code_image:
            return request.build_absolute_uri(obj.qr_code_image.url) if request else obj.qr_code_image.url
        return None

    def get_verify_url(self, obj):
        request = self.context.get('request')
        base = get_verify_base_url(request)
        return f"{base}/verify/{obj.reference_uuid}/"


class PublicVerificationSerializer(serializers.Serializer):
    reference_uuid = serializers.UUIDField()
    is_valid = serializers.BooleanField()
    status_label = serializers.CharField()
    student_name = serializers.CharField(required=False)
    identifier = serializers.CharField(required=False)
    department = serializers.CharField(required=False)
    signatory = serializers.CharField(required=False)
    issue_date = serializers.DateField(required=False)
    verification_source = serializers.CharField(default='Northwest University, Kano Central Registry')

