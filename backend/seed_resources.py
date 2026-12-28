import os
import re
import shutil
import django
import docx

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from django.conf import settings
from resources.models import Department, Course, PastQuestion, CurriculumDocument


MARKING_SCHEME_FILENAME_PATTERNS = [
    r'marking',
    r'mark[\s_-]?scheme',
    r'(?:^|[\s_-])ms(?:[\s_.-]|\d|$)',
    r'solution',
    r'answer[\s_-]?key',
    r'model[\s_-]?answer',
]
MARKING_SCHEME_CONTENT_KEYWORDS = [
    'marking scheme',
    'mark scheme',
    'model answer',
    'suggested answer',
    'answer key',
]

# Official course titles extracted directly from the inside header of each exam paper
AUTHENTIC_COURSE_TITLES = {
    'COS 101': 'Introduction to Computing',
    'COS 102': 'Problem Solving',
    'COS 201': 'Computer Programming I',
    'COS 202': 'Computer Programming II',
    'CSC 1210': 'Introduction to ICT',
    'CSC 2208': 'Discrete Structures',
    'CSC 223': 'Strategic Information System Management',
    'CSC 2305': 'Operating System I',
    'CSC 235': 'Business Process Modeling',
    'CSC 301': 'Data Structures',
    'CSC 315': 'Internet Programming',
    'CSC 3209': 'Formal Methods and Software Development',
    'CSC 3213': 'Operations Research',
    'CSC 3305': 'Computer Architecture',
    'CSC 3309': 'Application of Computer in Science',
    'CSC 3311': 'Algorithms and Complexity Analysis',
    'CSC 3413': 'Survey of Programming Languages',
    'CSC 4209': 'Human-Computer Interaction',
    'CSC 4302': 'Database Management System II',
    'CSC 4304': 'Data Communication and Networking',
    'CSC 4305': 'Artificial Intelligence',
    'CSC 4309': 'Operating Systems II',
    'CSC 4311': 'Computer Architecture II',
    'CSC 4316': 'Project Management',
    'CSC 4401': 'Software Engineering',
    'CYB 101': 'Introduction to Malware & Social Engineering',
    'CYB 102': 'Introduction to Data Protection & Regulations',
    'CYB 104': 'Introduction to Cloud Computing',
    'CYB 204': 'Python Programming',
    'CYB 208': 'Fundamentals of Networking',
    'CYB 301': 'Cryptographic Techniques',
    'CYB 307': 'Scientific Writing',
    'CYB 309': 'Operations & Incident Response',
    'CYB 311': 'Blockchain Technology',
    'CYB 3207': 'Information Security Engineering',
    'CYB 3209': 'Systems Security',
    'CYB 4205': 'Cloud Computing Security',
    'EEP 4206': 'Cyberpreneurship and Media Law',
    'ICT 114': 'Introduction to Open-Source Applications',
    'ICT 4301': 'Database Management Systems',
    'IFT 211': 'Digital Logic Design',
    'INS 204': 'Systems Analysis and Design',
    'ITC 1301': 'Introduction to Information Systems',
    'ITC 2212': 'Computer Scientist and Society',
    'ITC 2301': 'Visual Basic Workshop',
    'ITC 2308': 'Human-Computer Interaction',
    'ITC 2311': 'Systems Analysis and Design',
    'ITC 2313': 'Information Storage and Management',
    'ITC 2314': 'Computer System Theory',
    'ITC 3211': 'Introduction to Information Systems I',
    'ITC 3305': 'Satellite Communication',
    'ITC 3309': 'Object-Oriented Programming with Java',
    'ITC 4205': 'Introduction to Cloud Computing',
    'ITC 4324': 'Information Systems Analysis and Design',
}

# Papers whose filename lacked or obscured their real inside course code/department
FILENAME_COURSE_OVERRIDES = {
    'NUK-CYB_2024-2025_Session_Exam.docx': ('CYB 204', 'CYB', '200L'),
    'Database_QP_2025-2026.docx': ('ICT 4301', 'ICT', '400L'),
    'INTERNET_PROGRAMMING.docx': ('CSC 315', 'CSC', '300L'),
}


def is_valid_document_file(fpath):
    """Returns True if fpath exists and is a non-empty, valid document (not a 0-byte or dummy placeholder)."""
    if not fpath or not os.path.exists(fpath):
        return False
    size = os.path.getsize(fpath)
    if size <= 200:
        return False
    if fpath.lower().endswith('.pdf'):
        if size < 500:
            return False
        try:
            with open(fpath, 'rb') as f:
                header = f.read(5)
            if header != b'%PDF-':
                return False
        except OSError:
            return False
    return True


def is_marking_scheme_file(fpath, fname):
    """Returns True if a file is or contains a sensitive exam marking scheme (.docx or legacy .doc)."""
    fl = fname.lower()
    if any(re.search(pat, fl) for pat in MARKING_SCHEME_FILENAME_PATTERNS):
        return True
    if fpath and os.path.exists(fpath):
        if fl.endswith('.docx'):
            try:
                d = docx.Document(fpath)
                chunks = [p.text for p in d.paragraphs]
                for t in d.tables:
                    for row in t.rows:
                        chunks.extend(c.text for c in row.cells)
                text = ' '.join(chunks).lower()
                if any(kw in text for kw in MARKING_SCHEME_CONTENT_KEYWORDS):
                    return True
            except Exception:
                pass
        elif fl.endswith('.doc'):
            try:
                raw = open(fpath, 'rb').read()
                runs = re.findall(rb'[A-Za-z0-9 ,.;:()/\-\?]{6,}', raw)
                text = ' '.join(r.decode('latin-1', errors='ignore') for r in runs).lower()
                if any(kw in text for kw in MARKING_SCHEME_CONTENT_KEYWORDS):
                    return True
            except Exception:
                pass
    return False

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

    print("Removing any sensitive marking-scheme or empty/corrupt past questions from database & media...")
    removed_ms = 0
    for pq in list(PastQuestion.objects.all()):
        fname = os.path.basename(pq.file.name) if pq.file else ''
        fpath = pq.file.path if pq.file and os.path.exists(pq.file.path) else None
        if pq.exam_type == 'Marking Scheme' or is_marking_scheme_file(fpath, fname) or not is_valid_document_file(fpath):
            if fpath and os.path.exists(fpath):
                try:
                    os.remove(fpath)
                except OSError:
                    pass
            pq.delete()
            removed_ms += 1
    print(f"Removed {removed_ms} marking-scheme / invalid record(s).")

    print("Recursively scanning Past Qs directory for clean university exam papers...")
    # Walk all files in Past Qs
    added_count = 0
    skipped_ms = 0
    for root, dirs, files in os.walk(past_qs_dir):
        for fname in files:
            if fname.startswith('~$'):
                continue
            fpath = os.path.join(root, fname)
            if is_marking_scheme_file(fpath, fname):
                skipped_ms += 1
                continue
            if not is_valid_document_file(fpath):
                continue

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

            # Identify Exam Type (marking schemes are already excluded above)
            exam_type = 'Final Examination'
            if 'mcq' in fname.lower():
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

    print(f"Catalogued {added_count} clean exam papers (ignored {skipped_ms} marking-scheme files). Total clean PQs in DB: {PastQuestion.objects.count()}")

    # Re-align misfiled papers and normalize all Course titles to "<CODE> — <Official Paper Title>"
    dept_map = {'SEN': dept_se, 'CSC': dept_cs, 'CYB': dept_cyb, 'ICT': dept_ict}
    for pq in PastQuestion.objects.select_related('course', 'course__department').all():
        bname = os.path.basename(pq.file.name) if pq.file else ''
        if bname in FILENAME_COURSE_OVERRIDES:
            true_code, true_dept_code, true_level = FILENAME_COURSE_OVERRIDES[bname]
            true_dept = dept_map[true_dept_code]
            official_name = AUTHENTIC_COURSE_TITLES.get(true_code, pq.course.title)
            true_course, _ = Course.objects.update_or_create(
                code=true_code,
                defaults={
                    'department': true_dept,
                    'title': f"{true_code} — {official_name}",
                    'level': true_level,
                    'semester': pq.course.semester,
                    'credit_units': pq.course.credit_units,
                    'synopsis': f'Accredited course in {true_dept.name}.',
                }
            )
            if pq.course_id != true_course.id:
                pq.course = true_course
                pq.save(update_fields=['course'])

    updated_titles = 0
    for course in Course.objects.all():
        official = AUTHENTIC_COURSE_TITLES.get(course.code)
        if official:
            formatted = f"{course.code} — {official}"
            if course.title != formatted:
                course.title = formatted
                course.save(update_fields=['title'])
                updated_titles += 1
        elif re.search(r'marking\s*schem|\bms\b|questions\s+and\s+answers', course.title, re.I):
            cleaned = re.sub(r'(?i)\b(marking\s*schem\w*|ms|questions\s+and\s+answers)\b', '', course.title)
            cleaned = re.sub(r'\s+', ' ', cleaned).strip(' -_')
            course.title = cleaned or course.code
            course.save(update_fields=['title'])
            updated_titles += 1

    # Clean up bogus placeholder course code (CYB 2024 from year) if it has no past questions
    Course.objects.filter(code='CYB 2024', past_questions__isnull=True).delete()
    print(f"Normalized {updated_titles} course title(s) from inside exam papers (zero marking-scheme titles).")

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
