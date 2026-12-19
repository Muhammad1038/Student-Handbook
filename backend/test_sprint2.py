import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from django.test import Client
from accounts.models import StudentProfile
from handbook.models import Module, Question, Option, StudentProgress

client = Client()

# Get test student created in Sprint 1
prof = StudentProfile.objects.get(identifier='202652587398JA')
user = prof.user

# Obtain JWT token
login_resp = client.post('/api/v1/auth/login/', {'username': prof.identifier, 'password': 'Password123!'}, content_type='application/json')
token = login_resp.json()['access']
auth_header = {'HTTP_AUTHORIZATION': f'Bearer {token}'}

print('=== TEST 1: FETCH MODULE LIST ===')
list_resp = client.get('/api/v1/handbook/modules/', **auth_header)
print('Status:', list_resp.status_code)
modules = list_resp.json()
print(f'Total modules returned: {len(modules)}')
m1 = modules[0]
m2 = modules[1]
print(f"Module 1 ({m1['title']}) -> Unlocked: {m1['is_unlocked']}, Completed: {m1['is_completed']}")
print(f"Module 2 ({m2['title']}) -> Unlocked: {m2['is_unlocked']}, Completed: {m2['is_completed']}")
assert m1['is_unlocked'] is True, 'Module 1 should be unlocked'
assert m2['is_unlocked'] is False, 'Module 2 should be locked'

print('\n=== TEST 2: ATTEMPT TO ACCESS LOCKED MODULE 2 ===')
locked_resp = client.get(f"/api/v1/handbook/modules/{m2['id']}/", **auth_header)
print('Status on locked module access:', locked_resp.status_code)
print('Response message:', locked_resp.json().get('detail'))
assert locked_resp.status_code == 403, 'Should forbid access to locked module'

print('\n=== TEST 3: FETCH MODULE 1 QUIZ & VERIFY ANSWER LEAK PROTECTION ===')
quiz_resp = client.get(f"/api/v1/handbook/modules/{m1['id']}/quiz/", **auth_header)
print('Quiz Status:', quiz_resp.status_code)
quiz_data = quiz_resp.json()
print('Quiz Title:', quiz_data.get('title'))
first_q = quiz_data['questions'][0]
print(f"Question 1: {first_q['text']}")
has_leak = any('is_correct' in opt for opt in first_q['options'])
print(f'Answer key leaked in options? {has_leak}')
assert not has_leak, 'CRITICAL: Answer keys must never be leaked to client!'

print('\n=== TEST 4: SUBMIT QUIZ WITH WRONG ANSWERS (< 70% MASTERY) ===')
wrong_answers = []
for q in quiz_data['questions']:
    db_q = Question.objects.get(id=q['id'])
    wrong_opt = db_q.options.filter(is_correct=False).first()
    wrong_answers.append({'question_id': q['id'], 'selected_option_id': wrong_opt.id})

fail_resp = client.post(f"/api/v1/handbook/modules/{m1['id']}/quiz/submit/", {'answers': wrong_answers}, content_type='application/json', **auth_header)
print('Fail Submit Status:', fail_resp.status_code)
fail_data = fail_resp.json()
print(f"Score: {fail_data['score_percent']}% | Passed: {fail_data['passed']}")
print('Feedback message:', fail_data['message'])
assert fail_data['passed'] is False, 'Should fail with wrong answers'
assert fail_data['next_module_unlocked'] is False, 'Next module must NOT unlock on fail'

print('\n=== TEST 5: SUBMIT QUIZ WITH CORRECT ANSWERS (>= 70% MASTERY) ===')
correct_answers = []
for q in quiz_data['questions']:
    db_q = Question.objects.get(id=q['id'])
    correct_opt = db_q.options.filter(is_correct=True).first()
    correct_answers.append({'question_id': q['id'], 'selected_option_id': correct_opt.id})

pass_resp = client.post(f"/api/v1/handbook/modules/{m1['id']}/quiz/submit/", {'answers': correct_answers}, content_type='application/json', **auth_header)
print('Pass Submit Status:', pass_resp.status_code)
pass_data = pass_resp.json()
print(f"Score: {pass_data['score_percent']}% | Passed: {pass_data['passed']}")
print(f"XP Awarded: +{pass_data['xp_awarded']} XP")
print('Badges Earned:', pass_data['badges_earned'])
print('Next Module Unlocked:', pass_data['next_module_unlocked'])
assert pass_data['passed'] is True, 'Should pass with 100%'
assert pass_data['next_module_unlocked'] is True, 'Module 2 must unlock now'
assert 'Freshman Initiate' in pass_data['badges_earned'], 'Should award Freshman Initiate badge'

print('\n=== TEST 6: VERIFY MODULE 2 IS NOW ACCESSIBLE ===')
unlocked_resp = client.get(f"/api/v1/handbook/modules/{m2['id']}/", **auth_header)
print('Status on previously locked module:', unlocked_resp.status_code)
m2_detail = unlocked_resp.json()
print(f"Now reading Module 2: {m2_detail['title']} with {len(m2_detail['sections'])} sections!")
assert unlocked_resp.status_code == 200, 'Module 2 should now be readable'

print('\n=== TEST 7: PROGRESS SUMMARY & GAMIFICATION STATS ===')
prog_resp = client.get('/api/v1/handbook/progress/', **auth_header)
print('Progress Status:', prog_resp.status_code)
p_data = prog_resp.json()
print(f"Overall Handbook Progress: {p_data['overall_progress_percent']}%")
print(f"Completed Modules: {p_data['completed_modules']} / {p_data['total_modules']}")
print(f"Total XP Accumulated: {p_data['total_xp']} XP")
print(f"Badges Count: {p_data['badges_count']}")
print(f"Eligible for Certificate: {p_data['eligible_for_certificate']}")

print('\n=== SPRINT 2 INTEGRATION TESTS: 100% PASS ===')

