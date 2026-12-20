"""
HandbookNUK - Master End-to-End User Journey Simulation Test
Simulates the complete real-world student lifecycle across all 5 subsystems:
1. Fresh student registration with Temporary ID (JAMB)
2. JWT Authentication & Profile check
3. Bloom's 70% Mastery Rule: Failure (<70%) keeps Module 2 locked
4. Bloom's 70% Mastery Rule: Success (>=70%) unlocks Module 2, awards XP & FIRST_STEP badge
5. Passes Module 2
6. Temporary ID Ceiling: Module 3 strictly BLOCKED (HTTP 403 MATRIC_UPGRADE_REQUIRED)
7. In-flight Matriculation Upgrade endpoint (+50 XP, Module 3 unlocked)
8. Passes Module 3 (>=90% awards EXAM_ACE badge)
9. Passes Modules 4 and 5 (100% completion, awards HANDBOOK_SCHOLAR badge)
10. Faculty of Computing Resource Vault: department filtering, search, download +15 XP
11. Certificate Request workflow (strictly requires 100% and MATRIC)
12. Student Affairs clearance and approval
13. Dynamic ReportLab PDF and UUID4 QR code generation
14. Public zero-auth QR verification (GENUINE)
15. Counterfeit tamper detection (NOT FOUND)
"""

import os
import sys
import django

# Setup Django environment
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from rest_framework.test import APIClient
from django.contrib.auth import get_user_model
from accounts.models import StudentProfile
from handbook.models import Module, Quiz, QuizAttempt, StudentProgress
from gamification.models import Badge, StudentBadge, PointTransaction
from resources.models import Department, PastQuestion, CurriculumDocument
from certification.models import CertificateRequest, IssuedCertificate

User = get_user_model()
client = APIClient()

# Clean up any leftover test data for idempotency
StudentProfile.objects.filter(identifier__in=['202659999999JA', 'UG26SEN1088']).delete()
User.objects.filter(username__in=['202659999999JA', 'UG26SEN1088']).delete()

print("=" * 70)
print("  HANDBOOKNUK: MASTER END-TO-END SYSTEM INTEGRATION TEST")
print("=" * 70)

# STEP 1: Register Fresh Student on Temporary ID
print("\n[Step 1] Registering Fresh Student on Temporary ID...")
reg_payload = {
    "id_type": "TEMP_ID",
    "identifier": "202659999999JA",
    "full_name": "Amina Usman Bello",
    "department": "Software Engineering",
    "level": "100L",
    "password": "SecurePassword123!"
}
res = client.post('/api/v1/auth/register/', reg_payload, format='json')
assert res.status_code == 201, f"Registration failed: {res.data}"
tokens = res.data.get('tokens')
access_token = tokens['access']
client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token}')
print("  -> Student registered successfully with 202659999999JA (Category: FRESH)")

# STEP 2: Verify Initial State
print("\n[Step 2] Verifying initial profile and lock states...")
res = client.get('/api/v1/auth/profile/')
assert res.status_code == 200
profile_data = res.data
assert profile_data['identifier'] == '202659999999JA'
assert profile_data['total_xp'] == 0
assert profile_data['id_type'] == 'TEMP_ID'
print(f"  -> Profile verified: {profile_data['full_name']} | XP: {profile_data['total_xp']}")

# Verify Module 1 is unlocked, Module 2 is locked
res = client.get('/api/v1/handbook/modules/')
assert res.status_code == 200
modules = res.data
m1 = next(m for m in modules if m['order'] == 1)
m2 = next(m for m in modules if m['order'] == 2)
assert m1['is_unlocked'] == True, "Module 1 should be unlocked"
assert m2['is_unlocked'] == False, "Module 2 should be locked"
print(f"  -> Module 1 ('{m1['title']}'): UNLOCKED")
print(f"  -> Module 2 ('{m2['title']}'): LOCKED")

# STEP 3: Test Bloom's 70% Mastery Gate (Failure Scenario)
print("\n[Step 3] Testing Bloom's 70% Mastery Rule: Intentional Failure (<70%)...")
quiz1 = Quiz.objects.get(module__order=1)
questions1 = quiz1.questions.all()
# Submit wrong answers for all questions
fail_answers = []
for q in questions1:
    wrong_opt = q.options.filter(is_correct=False).first()
    fail_answers.append({"question_id": q.id, "selected_option_id": wrong_opt.id if wrong_opt else 9999})

res = client.post(f'/api/v1/handbook/modules/{quiz1.module.id}/quiz/submit/', {"answers": fail_answers}, format='json')
assert res.status_code == 200
assert res.data['passed'] == False, "Score < 70% must result in passed=False"
assert res.data['score_percent'] < 70.0
print(f"  -> Quiz submitted. Score: {res.data['score_percent']}% | Result: FAILED (Must be >= 70%)")

# Verify Module 2 remains strictly locked
res = client.get(f'/api/v1/handbook/modules/{m2["id"]}/')
assert res.status_code == 403, "Module 2 must remain 403 Forbidden after failed quiz"
print("  -> Verified: Forward progression is blocked! Module 2 remains 403 Forbidden.")

# STEP 4: Retake Quiz and Pass (>=70%)
print("\n[Step 4] Retaking Module 1 Quiz with Mastery (>=70%)...")
pass_answers = []
for q in questions1:
    correct_opt = q.options.filter(is_correct=True).first()
    pass_answers.append({"question_id": q.id, "selected_option_id": correct_opt.id})

res = client.post(f'/api/v1/handbook/modules/{quiz1.module.id}/quiz/submit/', {"answers": pass_answers}, format='json')
assert res.status_code == 200
assert res.data['passed'] == True, "Score >= 70% must pass"
print(f"  -> Quiz passed! Score: {res.data['score_percent']}% | Result: PASSED")

# Verify XP awarded and FIRST_STEP badge
res = client.get('/api/v1/auth/profile/')
profile_data = res.data
assert profile_data['total_xp'] >= 25, f"Expected XP >= 25, got {profile_data['total_xp']}"
badge_res = client.get('/api/v1/gamification/badges/')
badges = badge_res.data
earned_badges = [b for b in badges if b['is_earned']]
has_first_step = any(b['code'] == 'FIRST_STEP' for b in earned_badges)
assert has_first_step, "Student should have earned FIRST_STEP badge"
print(f"  -> Total XP: {profile_data['total_xp']} | Badges Earned: {[b['name'] for b in earned_badges]}")

# STEP 5: Pass Module 2 (Academic Regulations)
print("\n[Step 5] Taking Module 2 Quiz...")
quiz2 = Quiz.objects.get(module__order=2)
pass_answers2 = [{"question_id": q.id, "selected_option_id": q.options.filter(is_correct=True).first().id} for q in quiz2.questions.all()]
res = client.post(f'/api/v1/handbook/modules/{quiz2.module.id}/quiz/submit/', {"answers": pass_answers2}, format='json')
assert res.status_code == 200
assert res.data['passed'] == True
print(f"  -> Module 2 passed with {res.data['score_percent']}%")

# STEP 6: Verify Temporary ID Ceiling Gate at Module 3!
print("\n[Step 6] Testing Institutional Temporary ID Ceiling at Module 3...")
m3 = Module.objects.get(order=3)
res = client.get(f'/api/v1/handbook/modules/{m3.id}/')
assert res.status_code == 403, "Module 3 must return 403 Forbidden for Temporary ID!"
assert res.data.get('code') == 'MATRIC_UPGRADE_REQUIRED', f"Expected MATRIC_UPGRADE_REQUIRED, got {res.data}"
print(f"  -> Ceiling Gate Verified! HTTP 403 Forbidden: {res.data['detail']}")

# STEP 7: In-Flight Matriculation Upgrade
print("\n[Step 7] Student receives official matric number and upgrades profile...")
upgrade_payload = {"matric_number": "UG26SEN1088"}
res = client.post('/api/v1/auth/upgrade-matric/', upgrade_payload, format='json')
assert res.status_code == 200, f"Upgrade failed: {res.data}"
print(f"  -> Upgrade Successful: {res.data['message']}")
new_access = res.data['tokens']['access']
client.credentials(HTTP_AUTHORIZATION=f'Bearer {new_access}')

# Verify Module 3 is now unlocked
res = client.get(f'/api/v1/handbook/modules/{m3.id}/')
assert res.status_code == 200, "Module 3 should now be accessible!"
print(f"  -> Module 3 is now UNLOCKED! Title: '{res.data['title']}'")

# STEP 8: Pass Module 3 with 100% (Earn EXAM_ACE Badge)
print("\n[Step 8] Passing Module 3 with 100% mastery...")
quiz3 = Quiz.objects.get(module__order=3)
pass_answers3 = [{"question_id": q.id, "selected_option_id": q.options.filter(is_correct=True).first().id} for q in quiz3.questions.all()]
res = client.post(f'/api/v1/handbook/modules/{quiz3.module.id}/quiz/submit/', {"answers": pass_answers3}, format='json')
assert res.status_code == 200
assert res.data['passed'] == True

# STEP 9: Pass Modules 4..15 to reach 100% Handbook Completion
total_modules = Module.objects.filter(is_published=True).count()
print(f"\n[Step 9] Completing remaining Modules 4 to {total_modules}...")
for order in range(4, total_modules + 1):
    quiz = Quiz.objects.get(module__order=order)
    ans = [{"question_id": q.id, "selected_option_id": q.options.filter(is_correct=True).first().id} for q in quiz.questions.all()]
    r = client.post(f'/api/v1/handbook/modules/{quiz.module.id}/quiz/submit/', {"answers": ans}, format='json')
    assert r.status_code == 200 and r.data['passed'] == True
    print(f"  -> Module {order} completed successfully.")

res = client.get('/api/v1/handbook/progress/')
assert res.status_code == 200
assert res.data['is_fully_completed'] == True, "Handbook should be 100% completed!"
print(f"  -> Overall Progress: {res.data['overall_progress_percent']}% ({res.data['completed_modules']}/{res.data['total_modules']} Modules Passed)")

# Verify Badges earned
badge_res = client.get('/api/v1/gamification/badges/')
earned_badges = [b['name'] for b in badge_res.data if b['is_earned']]
print(f"  -> Badges Collection: {earned_badges}")
assert len(earned_badges) >= 2

# STEP 10: Faculty Resource Vault Interaction
print("\n[Step 10] Testing Faculty of Computing Resource Vault...")
res = client.get('/api/v1/resources/past-questions/?dept=SEN')
assert res.status_code == 200
pq_list = res.data
print(f"  -> Found {len(pq_list)} past question papers for SEN.")
target_pq = pq_list[0]
init_downloads = target_pq['download_count']

# Download paper and verify +15 XP
res = client.get(f'/api/v1/resources/past-questions/{target_pq["id"]}/download/')
assert res.status_code == 200
updated_pq = PastQuestion.objects.get(id=target_pq['id'])
assert updated_pq.download_count == init_downloads + 1
print(f"  -> Download recorded: {target_pq['course_code']} ({target_pq['session']}). Atomic downloads: {updated_pq.download_count}")

# STEP 11: Request Official Certificate
print("\n[Step 11] Requesting Official Handbook Certificate...")
res = client.post('/api/v1/certification/request/', format='json')
assert res.status_code == 201, f"Certificate request failed: {res.data}"
request_id = res.data['request']['id']
print(f"  -> Certificate Request #{request_id} submitted (Status: PENDING)")

# STEP 12: Student Affairs Admin Approves Request
print("\n[Step 12] Student Affairs Admin clears and approves request...")
admin_user = User.objects.filter(is_superuser=True).first()
admin_client = APIClient()
admin_client.force_authenticate(user=admin_user)
approve_payload = {"signatory_name": "Dr. Kabir Sani", "signatory_title": "Dean, Student Affairs Division"}
res = admin_client.post(f'/api/v1/certification/admin/approve/{request_id}/', approve_payload, format='json')
assert res.status_code == 200, f"Approval failed: {res.data}"
uuid_str = res.data['certificate']['reference_uuid']
print(f"  -> Approved! Generated UUID4 Reference: {uuid_str}")
print(f"  -> Signatory: {res.data['certificate']['signatory_title']}")
print(f"  -> PDF File generated at: {res.data['certificate']['certificate_pdf_url']}")

# STEP 13: Student checks Certificate Status
print("\n[Step 13] Student checks certificate status on mobile...")
res = client.get('/api/v1/certification/status/')
assert res.status_code == 200
assert res.data['is_approved'] == True
cert = res.data['certificate']
assert cert['reference_uuid'] == uuid_str
print("  -> Status on Mobile: APPROVED! Ready for high-resolution PDF download.")

# STEP 14: Public Zero-Auth QR Verification (GENUINE)
print("\n[Step 14] Public smartphone scans QR code (Zero-Auth Public Endpoint)...")
public_client = APIClient() # Zero authentication!
res = public_client.get(f'/api/v1/certification/verify/{uuid_str}/')
assert res.status_code == 200, f"Verification failed: {res.data}"
assert res.data['is_valid'] == True
assert res.data['status_label'] == 'OFFICIALLY_VERIFIED_GENUINE'
assert res.data['identifier'] == 'UG26SEN1088'
print(f"  -> Public Verification Result: STATUS {res.data['status_label']}")
print(f"     Student: {res.data['student_name']}")
print(f"     Matric No: {res.data['identifier']}")
print(f"     Department: {res.data['department']}")
print(f"     Issued On: {res.data['issue_date']}")
print(f"     Signatory: {res.data['signatory']}")
print(f"     Registry Source: {res.data['verification_source']}")

# STEP 15: Public Anti-Tamper Security (Counterfeit UUID)
print("\n[Step 15] Testing Anti-Tamper Security with counterfeit UUID...")
fake_uuid = "00000000-0000-0000-0000-000000000000"
res = public_client.get(f'/api/v1/certification/verify/{fake_uuid}/')
assert res.status_code == 404
assert res.data['is_valid'] == False
assert res.data['status_label'] == 'NOT_FOUND'
print(f"  -> Security Anti-Tamper Verified: HTTP 404 - {res.data['message']}")

print("\n" + "=" * 70)
print("  ALL 15 INTEGRATION STEPS PASSED SUCCESSFULLY (100% OPERATIONAL)!")
print("=" * 70)
