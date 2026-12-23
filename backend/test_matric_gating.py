import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from django.test import Client
from django.contrib.auth import get_user_model
from accounts.models import StudentProfile
from handbook.models import Module, StudentProgress, Question, Option

User = get_user_model()
client = Client()

# Clean up test IDs for idempotency
StudentProfile.objects.filter(identifier__in=['202651048291AB', 'UG24SEN9999']).delete()
User.objects.filter(username__in=['202651048291AB', 'UG24SEN9999']).delete()

print('=== 1. REGISTER FRESH STUDENT WITH TEMPORARY ID ===')
reg_payload = {
    'id_type': 'TEMP_ID',
    'identifier': '202651048291AB',
    'full_name': 'Fatima Aliyu Umar',
    'department': 'Software Engineering',
    'level': '100L',
    'password': 'Password123!'
}
reg_resp = client.post('/api/v1/auth/register/', reg_payload, content_type='application/json')
assert reg_resp.status_code == 201
student_token = reg_resp.json()['tokens']['access']
auth_header = {'HTTP_AUTHORIZATION': f'Bearer {student_token}'}

prof = StudentProfile.objects.get(identifier='202651048291AB')
print(f"Registered student: {prof.full_name} | Type: {prof.id_type} | ID: {prof.identifier}")

# Helper to pass a quiz with 100%
def pass_module_quiz(mod_order):
    mod = Module.objects.get(order=mod_order)
    quiz = mod.quiz
    answers = []
    for q in quiz.questions.all():
        c_opt = q.options.filter(is_correct=True).first()
        answers.append({'question_id': q.id, 'selected_option_id': c_opt.id})
    resp = client.post(f'/api/v1/handbook/modules/{mod.id}/quiz/submit/', {'answers': answers}, content_type='application/json', **auth_header)
    return resp.json()

print('\n=== 2. PASS MODULE 1 (HISTORY & VISION) ===')
res1 = pass_module_quiz(1)
print(f"Module 1 passed: {res1['passed']} | Next Module Unlocked: {res1['next_module_unlocked']}")
assert res1['next_module_unlocked'] is True, "Module 2 should unlock after passing Module 1"

print('\n=== 3. PASS MODULE 2 & MODULE 3 ON TEMPORARY ID (GATE TEST) ===')
res2 = pass_module_quiz(2)
print(f"Module 2 passed: {res2['passed']} | Next Module (3) Unlocked: {res2['next_module_unlocked']}")
assert res2['next_module_unlocked'] is True, "Module 3 should unlock after passing Module 2"

res3 = pass_module_quiz(3)
print(f"Module 3 passed: {res3['passed']}")
print(f"Next Module (4) Unlocked: {res3['next_module_unlocked']}")
print(f"Requires Matric Upgrade: {res3['requires_matric_upgrade']}")
print(f"Feedback Message: {res3['message']}")
assert res3['next_module_unlocked'] is False, "CRITICAL: Module 4 must NOT unlock on Temporary ID!"
assert res3['requires_matric_upgrade'] is True, "CRITICAL: System must prompt for Matric Number upgrade!"

print('\n=== 4. VERIFY MODULE 4 ACCESS IS STRICTLY FORBIDDEN ===')
mod4 = Module.objects.get(order=4)
mod4_access = client.get(f'/api/v1/handbook/modules/{mod4.id}/', **auth_header)
print(f"Access to Module 4 Status: {mod4_access.status_code}")
print(f"Forbidden Detail: {mod4_access.json().get('detail')}")
assert mod4_access.status_code == 403, "Must return 403 Forbidden for Module 4 on Temporary ID"

print('\n=== 5. VERIFY CERTIFICATE REQUEST IS BLOCKED FOR TEMPORARY ID ===')
cert_req = client.post('/api/v1/certification/request/', **auth_header)
print(f"Certificate Request Status: {cert_req.status_code}")
print(f"Block Detail: {cert_req.json().get('detail')}")
assert cert_req.status_code == 400

print('\n=== 6. UPGRADE PROFILE WITH OFFICIAL MATRICULATION NUMBER ===')
new_matric_payload = {'matric_number': 'UG24SEN9999'}
upgrade_resp = client.post('/api/v1/auth/upgrade-matric/', new_matric_payload, content_type='application/json', **auth_header)
print(f"Upgrade Status: {upgrade_resp.status_code}")
up_data = upgrade_resp.json()
print(f"Upgrade Message: {up_data['message']}")
print(f"New Identifier: {up_data['new_identifier']}")
print(f"Milestone XP Awarded: +{up_data['xp_awarded']} XP")
print(f"Module 4 Unlocked Automatically: {up_data['module_4_unlocked']}")
assert upgrade_resp.status_code == 200
assert up_data['module_4_unlocked'] is True, "Upgrading to official matric must automatically unlock Module 4!"

# Use refreshed token
new_token = up_data['tokens']['access']
new_auth_header = {'HTTP_AUTHORIZATION': f'Bearer {new_token}'}

print('\n=== 7. VERIFY MODULE 4 IS NOW FULLY UNLOCKED AND ACCESSIBLE ===')
mod4_access_after = client.get(f'/api/v1/handbook/modules/{mod4.id}/', **new_auth_header)
print(f"Access to Module 4 Status: {mod4_access_after.status_code}")
print(f"Now studying Module 4: {mod4_access_after.json().get('title')}")
assert mod4_access_after.status_code == 200, "Module 4 must now be readable!"

print('\n=== ALL MATRICULATION GATING CRITERIA MET AND 100% VERIFIED! ===')

