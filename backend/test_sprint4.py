import os
import uuid
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from django.test import Client
from accounts.models import StudentProfile, User
from handbook.models import Module, StudentProgress, Quiz, QuizAttempt
from certification.models import CertificateRequest, IssuedCertificate

client = Client()

# 1. Student setup
prof = StudentProfile.objects.get(identifier='202652587398JA')
login_resp = client.post('/api/v1/auth/login/', {'username': prof.identifier, 'password': 'Password123!'}, content_type='application/json')
student_token = login_resp.json()['access']
student_auth = {'HTTP_AUTHORIZATION': f'Bearer {student_token}'}

# Admin setup
admin_user = User.objects.get(username='admin')
admin_login = client.post('/api/v1/auth/login/', {'username': 'admin', 'password': 'AdminPassword123!'}, content_type='application/json')
admin_token = admin_login.json()['access']
admin_auth = {'HTTP_AUTHORIZATION': f'Bearer {admin_token}'}

print('=== TEST 1: STRICT GATING — REQUEST CERTIFICATE BEFORE 100% COMPLETION ===')
premature_req = client.post('/api/v1/certification/request/', **student_auth)
print('Status:', premature_req.status_code)
print('Error response:', premature_req.json().get('detail'))
assert premature_req.status_code == 400, 'Must block certificate request when completion < 100%'

print('\n=== TEST 2: COMPLETE ALL REMAINING MODULES WITH 100% MASTERY ===')
for mod in Module.objects.filter(is_published=True):
    prog, _ = StudentProgress.objects.get_or_create(student=prof, module=mod)
    prog.is_unlocked = True
    prog.is_completed = True
    prog.highest_score = 100.00
    prog.save()

summary_resp = client.get('/api/v1/handbook/progress/', **student_auth)
summary = summary_resp.json()
print(f"Overall Progress: {summary['overall_progress_percent']}% | Fully Completed: {summary['is_fully_completed']}")
assert summary['is_fully_completed'] is True, 'Student must now be at 100% completion'

print('\n=== TEST 3: SUBMIT CERTIFICATE REQUEST (NOW AT 100%) ===')
valid_req = client.post('/api/v1/certification/request/', **student_auth)
print('Status:', valid_req.status_code)
req_data = valid_req.json()
print('Message:', req_data.get('message'))
req_id = req_data['request']['id']
print(f"Request ID: {req_id} | Status: {req_data['request']['status']}")
assert valid_req.status_code in [200, 201]
assert req_data['request']['status'] == 'PENDING'

print('\n=== TEST 4: STUDENT AFFAIRS ADMIN APPROVAL & ASSET GENERATION ===')
approve_resp = client.post(f'/api/v1/certification/admin/approve/{req_id}/', **admin_auth)
print('Status:', approve_resp.status_code)
appr_data = approve_resp.json()
print('Approval Message:', appr_data.get('message'))
issued_cert = appr_data['certificate']
cert_uuid = issued_cert['reference_uuid']
print(f"Reference UUID: {cert_uuid}")
print(f"PDF URL: {issued_cert['certificate_pdf_url']}")
print(f"QR URL: {issued_cert['qr_code_url']}")
assert approve_resp.status_code == 200

# Verify physical files exist on disk
pdf_rel = IssuedCertificate.objects.get(reference_uuid=cert_uuid).certificate_pdf.name
pdf_abs = os.path.join(django.conf.settings.MEDIA_ROOT, pdf_rel)
print(f"Verified physical PDF generated: {os.path.exists(pdf_abs)} ({os.path.getsize(pdf_abs)} bytes)")
assert os.path.exists(pdf_abs) and os.path.getsize(pdf_abs) > 1000

print('\n=== TEST 5: STUDENT CHECKS APPROVED STATUS & DOWNLOAD LINK ===')
status_resp = client.get('/api/v1/certification/status/', **student_auth)
print('Status:', status_resp.status_code)
st_data = status_resp.json()
print(f"Is Approved: {st_data['is_approved']} | Status: {st_data['status']}")
print(f"Student Download Link: {st_data['certificate']['certificate_pdf_url']}")
assert st_data['is_approved'] is True

print('\n=== TEST 6: PUBLIC ZERO-AUTH QR VERIFICATION (SCANNING QR CODE) ===')
# Notice: zero auth headers passed! (Any smartphone scanner)
verify_resp = client.get(f'/api/v1/certification/verify/{cert_uuid}/')
print('Public Verify Status:', verify_resp.status_code)
v_data = verify_resp.json()
print(f"Status Label: {v_data.get('status_label')}")
print(f"Verified Name: {v_data.get('student_name')}")
print(f"Verified ID: {v_data.get('identifier')}")
print(f"Department: {v_data.get('department')}")
print(f"Signatory: {v_data.get('signatory')}")
assert verify_resp.status_code == 200
assert v_data['is_valid'] is True
assert v_data['status_label'] == 'OFFICIALLY_VERIFIED_GENUINE'
assert v_data['student_name'] == prof.full_name

print('\n=== TEST 7: TAMPER CHECK WITH FAKE UUID ===')
fake_uuid = str(uuid.uuid4())
tamper_resp = client.get(f'/api/v1/certification/verify/{fake_uuid}/')
print('Fake UUID Status:', tamper_resp.status_code)
print('Tamper Label:', tamper_resp.json().get('status_label'))
assert tamper_resp.status_code == 404
assert tamper_resp.json()['is_valid'] is False

print('\n=== SPRINT 4 INTEGRATION TESTS: 100% PASS ===')

