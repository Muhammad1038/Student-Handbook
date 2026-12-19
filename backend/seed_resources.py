import os
import re
import shutil
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from django.conf import settings
from resources.models import Department, Course, PastQuestion, CurriculumDocument

def seed_comprehensive_resources():
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    past_qs_dir = os.path.join(base_dir, 'Past Qs')
    curricula_dir = os.path.join(base_dir, 'Courses Curriculum')

    media_pq_dir = os.path.join(settings.MEDIA_ROOT, 'past_questions')
    media_curr_dir = os.path.join(settings.MEDIA_ROOT, 'curricula')
    os.makedirs(media_pq_dir, exist_ok=True)
    os.makedirs(media_curr_dir, exist_ok=True)

    dept_se = Department.objects.get(code='SEN')
    dept_cs = Department.objects.get(code='CSC')
    dept_cyb = Department.objects.get(code='CYB')
    dept_ict = Department.objects.get(code='ICT')

    print("Recursively scanning Past Qs directory for real university exam files...")
    # Walk all files in Past Qs
    added_count = 0
    for root, dirs, files in os.walk(past_qs_dir):
        for fname in files:
            if fname.startswith('~$'):
                continue
            fpath = os.path.join(root, fname)

            # Determine department
            dept = dept_ict
            if 'cyb' in root.lower() or 'cyb' in fname.lower():
                dept = dept_cyb
            elif 'csc' in fname.lower():
                dept = dept_cs
            elif 'sen' in fname.lower() or 'se' in fname.lower():
                dept = dept_se

            # Extract course code pattern (e.g. CYB104, CYB 208, ITC 2301, ITC1301, ICT3207, etc.)
            match = re.search(r'([A-Za-z]{3})\s*[-_]?\s*([0-9]{3,4})', fname)
            if match:
                prefix = match.group(1).upper()
                num = match.group(2)
                code_formatted = f"{prefix} {num}"
                level = f"{num[0]}00L" if len(num) >= 3 else "100L"
            else:
                code_formatted = f"{dept.code} 201"
                level = "200L"

            # Clean Course Title
            course_title = fname.replace('.pdf', '').replace('.docx', '').replace('.doc', '').replace('_', ' ')
            if len(course_title) > 60:
                course_title = course_title[:60] + "..."

            # Create or get Course
            course, _ = Course.objects.get_or_create(
                code=code_formatted,
                defaults={
                    'department': dept,
                    'title': course_title,
                    'level': level,
                    'semester': 'Harmattan' if '1st' in root.lower() or 'harmattan' in fname.lower() else 'Rain',
                    'credit_units': 2,
                    'synopsis': f'Accredited course in {dept.name}.'
                }
            )

            # Copy file to media
            dest_name = re.sub(r'[^\w\-_\.]', '_', fname)
            dest_path = os.path.join(media_pq_dir, dest_name)
            try:
                shutil.copy2(fpath, dest_path)
            except Exception as e:
                print(f"Error copying {fname}: {e}")
                continue

            # Identify Exam Type
            exam_type = 'Final Examination'
            if 'marking' in fname.lower() or 'ms' in fname.lower():
                exam_type = 'Marking Scheme'
            elif 'mcq' in fname.lower():
                exam_type = 'MCQ Paper'
            elif 'type b' in fname.lower():
                exam_type = 'Type B Exam'
            elif 'type d' in fname.lower():
                exam_type = 'Type D Exam'

            rel_file_path = f"past_questions/{dest_name}"
            PastQuestion.objects.get_or_create(
                course=course,
                session='2024/2025',
                exam_type=exam_type,
                defaults={
                    'semester': course.semester,
                    'file': rel_file_path,
                    'download_count': 15
                }
            )
            added_count += 1

    print(f"Successfully processed and catalogued {added_count} real exam documents from Past Qs!")

    # Seed Curricula
    print("\nVerifying Department Curricula from workspace...")
    curr_mappings = [
        ('SEN', 'Department of Software Engineering Students Handbook & Curriculum', 'Depratment of Software_Engineering_students_handbook.docx'),
        ('CSC', 'CCMAS Computer Science Curriculum v3', 'CCMAS Computer Science_v3.docx'),
        ('CYB', 'BSc Cybersecurity Students Handbook 2024', 'bsc_cybersecurity_students_handbook_2024.docx'),
        ('ICT', 'CCMAS Information and Communication Technology Curriculum v3', 'CCMAS Information and Communication Technology_v3.docx'),
    ]

    for dept_code, title, fname in curr_mappings:
        src = os.path.join(curricula_dir, fname)
        if not os.path.exists(src):
            continue

        dest_name = re.sub(r'[^\w\-_\.]', '_', fname)
        dest = os.path.join(media_curr_dir, dest_name)
        shutil.copy2(src, dest)
        rel_path = f"curricula/{dest_name}"

        dept = Department.objects.get(code=dept_code)
        CurriculumDocument.objects.get_or_create(
            department=dept,
            title=title,
            defaults={'file': rel_path}
        )
        print(f"[Curriculum Active] {dept.code}: {title}")

    total_courses = Course.objects.count()
    total_pqs = PastQuestion.objects.count()
    print(f"\nResource Vault Summary: {total_courses} courses and {total_pqs} past questions indexed across all 4 departments.")

if __name__ == '__main__':
    seed_comprehensive_resources()
