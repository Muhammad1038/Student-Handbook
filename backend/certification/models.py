import uuid
from django.db import models
from accounts.models import User, StudentProfile

class CertificateRequest(models.Model):
    class Status(models.TextChoices):
        PENDING = 'PENDING', 'Pending Review'
        APPROVED = 'APPROVED', 'Approved'
        REJECTED = 'REJECTED', 'Rejected'

    student = models.OneToOneField(StudentProfile, on_delete=models.CASCADE, related_name='certificate_request')
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    rejection_reason = models.TextField(blank=True, default='')
    requested_at = models.DateTimeField(auto_now_add=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    reviewed_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='reviewed_certificates')

    class Meta:
        ordering = ['-requested_at']

    def __str__(self):
        return f"{self.student.identifier} - Certificate [{self.status}]"


class IssuedCertificate(models.Model):
    request = models.OneToOneField(CertificateRequest, on_delete=models.CASCADE, related_name='issued_certificate')
    student = models.ForeignKey(StudentProfile, on_delete=models.CASCADE, related_name='issued_certificates')
    reference_uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False, db_index=True)
    signatory_title = models.CharField(max_length=150, default='Dean, Student Affairs Division')
    issued_at = models.DateField(auto_now_add=True)
    certificate_pdf = models.FileField(upload_to='certificates/')
    qr_code_image = models.ImageField(upload_to='certificates/qr_codes/', blank=True, null=True)

    class Meta:
        ordering = ['-issued_at']

    def __str__(self):
        return f"Certificate {self.reference_uuid} ({self.student.full_name})"
