import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from django.test import Client
from accounts.models import StudentProfile
from resources.models import Department, Course, PastQuestion, CurriculumDocument

client = Client()

# 0. Verify Temporary ID student is strictly blocked (403) from Resource Vault
temp_prof = StudentProfile.objects.get(identifier='202652587398JA')
temp_login = client.post('/api/v1/auth/login/', {'username': temp_prof.identifier, 'password': 'Password123!'}, content_type='application/json')
temp_auth = {'HTTP_AUTHORIZATION': f"Bearer {temp_login.json()['access']}"}
print('=== TEST 0: VERIFY TEMP_ID IS BLOCKED FROM RESOURCE VAULT ===')
for ep in ['/api/v1/resources/past-questions/', '/api/v1/resources/courses/', '/api/v1/resources/curricula/']:
    r_blk = client.get(ep, **temp_auth)
    print(f'TEMP_ID -> {ep}: {r_blk.status_code}')
    assert r_blk.status_code == 403, f'TEMP_ID must be blocked from {ep}'

# Authenticate verified MATRIC student
prof = StudentProfile.objects.get(identifier='UG22SEN1031')
initial_xp = prof.total_xp
login_resp = client.post('/api/v1/auth/login/', {'username': prof.identifier, 'password': 'Password123!'}, content_type='application/json')
token = login_resp.json()['access']
auth_header = {'HTTP_AUTHORIZATION': f'Bearer {token}'}

print('=== TEST 1: FETCH ALL 4 COMPUTING DEPARTMENTS ===')
dept_resp = client.get('/api/v1/resources/departments/', **auth_header)
print('Status:', dept_resp.status_code)
depts = dept_resp.json()
print(f'Total departments returned: {len(depts)}')
for d in depts:
    print(f"-> {d['name']} ({d['code']}): {d['courses_count']} courses, {d['past_questions_count']} past exam papers")
assert len(depts) == 4, 'Must return exactly 4 departments'

print('\n=== TEST 2: FILTER COURSES BY DEPARTMENT & LEVEL ===')
course_resp = client.get('/api/v1/resources/courses/?dept=CYB&level=200L', **auth_header)
print('Status:', course_resp.status_code)
courses = course_resp.json()
print(f'Found {len(courses)} 200L courses in Cybersecurity:')
for c in courses:
    print(f"-> {c['code']}: {c['title']} ({c['semester']})")
assert len(courses) > 0, 'Should find 200L CYB courses'

print('\n=== TEST 3: SEARCH PAST QUESTIONS (KEYWORD SEARCH) ===')
pq_search = client.get('/api/v1/resources/past-questions/?q=Networking', **auth_header)
print('Status:', pq_search.status_code)
pqs = pq_search.json()
print(f"Search for 'Networking' returned {len(pqs)} exam papers:")
for p in pqs:
    print(f"-> {p['course_code']} ({p['session']}): {p['exam_type']}")
assert len(pqs) > 0, 'Should return matching networking exams'

print('\n=== TEST 4: DOWNLOAD PAST QUESTION & GAMIFIED VAULT XP AWARD ===')
test_pq = PastQuestion.objects.first()
initial_downloads = test_pq.download_count
dl_resp = client.get(f'/api/v1/resources/past-questions/{test_pq.id}/download/', **auth_header)
print('Download Status:', dl_resp.status_code)

test_pq.refresh_from_db()
print(f'Download count: {initial_downloads} -> {test_pq.download_count}')
assert test_pq.download_count == initial_downloads + 1, 'Download count must increment atomically'

prof.refresh_from_db()
print(f'Student XP: {initial_xp} -> {prof.total_xp} (+{prof.total_xp - initial_xp} XP earned)')
assert prof.total_xp == initial_xp + 15, 'Student should earn +15 Vault XP for downloading an exam paper'

print('\n=== TEST 5: DEPARTMENT-SCOPED CURRICULUM REPOSITORY ===')
curr_resp = client.get('/api/v1/resources/curricula/', **auth_header)
print('Curricula Status:', curr_resp.status_code)
currs = curr_resp.json()
print(f'Accredited Curricula Documents returned for {prof.department}: {len(currs)}')
for cur in currs:
    print(f"-> {cur['department_code']}: {cur['title']}")
assert len(currs) == 1 and currs[0]['department_code'] == 'SEN', 'Student must only see their own department curriculum'

print('\n=== SPRINT 3 INTEGRATION TESTS: 100% PASS ===')

