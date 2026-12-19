from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from accounts.models import StudentProfile
from resources.models import Department, Course
from handbook.models import Module, Section, Quiz, Question, Option
from gamification.models import Badge

User = get_user_model()

class Command(BaseCommand):
    help = 'Seeds initial departments, badges, handbook modules, and admin user for HandbookNUK'

    def handle(self, *args, **kwargs):
        self.stdout.write("Starting HandbookNUK database seeding...")

        # 1. Superuser
        if not User.objects.filter(username='admin').exists():
            admin_user = User.objects.create_superuser(
                username='admin',
                email='admin@nuk.edu.ng',
                password='AdminPassword123!',
                role=User.Role.ADMIN
            )
            self.stdout.write(self.style.SUCCESS("Created admin superuser: admin / AdminPassword123!"))

        # 2. Departments
        departments = [
            ('SEN', 'Software Engineering', 'Department of Software Engineering, Faculty of Computing'),
            ('CSC', 'Computer Science', 'Department of Computer Science, Faculty of Computing'),
            ('CYB', 'Cybersecurity', 'Department of Cybersecurity, Faculty of Computing'),
            ('ICT', 'Information and Communication Technology', 'Department of ICT, Faculty of Computing'),
        ]
        dept_objs = {}
        for code, name, desc in departments:
            d, _ = Department.objects.get_or_create(code=code, defaults={'name': name, 'description': desc})
            dept_objs[code] = d
        self.stdout.write(self.style.SUCCESS(f"Verified {len(departments)} Faculty of Computing departments."))

        # 3. Badges
        badges = [
            ('FIRST_STEP', 'Freshman Initiate', 'Successfully completed Module 1 and took the first step.', 'school', 50),
            ('EXAM_ACE', 'Examination Ace', 'Passed the Examination Regulations quiz with distinction.', 'military_tech', 75),
            ('STREAK_3', 'Consistent Scholar', 'Maintained a 3-day active learning streak.', 'local_fire_department', 30),
            ('HANDBOOK_SCHOLAR', 'Handbook Master', 'Completed all handbook modules with verified 70%+ mastery.', 'workspace_premium', 150),
        ]
        for code, name, desc, icon, xp in badges:
            Badge.objects.get_or_create(code=code, defaults={'name': name, 'description': desc, 'icon_name': icon, 'xp_value': xp})
        self.stdout.write(self.style.SUCCESS(f"Verified {len(badges)} gamification milestone badges."))

        # 4. Modules, Sections & Quizzes
        modules_data = [
            {
                'order': 1,
                'title': 'University Vision, Mission & Historical Heritage',
                'description': 'History of Northwest University, Kano, motto, vision, mission and matriculation obligations.',
                'minutes': 5,
                'sections': [
                    ('1.1 Establishment and Philosophy', 'Northwest University, Kano was established to provide sound scientific and humanities education with strong moral grounding. Every student admitted is expected to uphold the university core values of integrity, scholarship, and community service.'),
                    ('1.2 Matriculation Obligation', 'Matriculation marks the formal entry of a candidate into university membership. A student is only recognised as a bona fide student upon signing the Matriculation Oath and receiving an official matriculation number or approved temporary registration token.')
                ],
                'quiz': {
                    'title': 'Module 1 Quiz: University Heritage & Matriculation',
                    'questions': [
                        ('What marks a candidate\'s formal and legal admission into Northwest University?', [
                            ('Writing the UTME examination', False),
                            ('Signing the Matriculation Oath and Register', True),
                            ('Visiting the campus library', False),
                            ('Joining a departmental student club', False)
                        ]),
                        ('Which of the following is a core pillar of Northwest University, Kano?', [
                            ('Profit generation', False),
                            ('Integrity, scholarship, and community service', True),
                            ('Commercial competition', False),
                            ('Part-time employment', False)
                        ])
                    ]
                }
            },
            {
                'order': 2,
                'title': 'Academic Regulations, Course Registration & CGPA',
                'description': 'Registration deadlines, minimum credit load, credit units, and Grade Point Average calculations.',
                'minutes': 7,
                'sections': [
                    ('2.1 Course Registration Deadlines', 'Course registration commences at the beginning of each semester and closes exactly two (2) weeks after commencement of lectures. Late registration incurs penalty fees and closes permanently by week four.'),
                    ('2.2 Minimum and Maximum Credit Loads', 'An undergraduate student must register a minimum of 15 credit units and a maximum of 24 credit units per semester, unless granted Senate waiver.')
                ],
                'quiz': {
                    'title': 'Module 2 Quiz: Academic System & Credits',
                    'questions': [
                        ('What is the standard minimum credit unit load per semester for a full-time student?', [
                            ('10 credit units', False),
                            ('15 credit units', True),
                            ('25 credit units', False),
                            ('30 credit units', False)
                        ]),
                        ('Normal course registration closes how many weeks after commencement of lectures?', [
                            ('1 week', False),
                            ('2 weeks', True),
                            ('6 weeks', False),
                            ('At the end of the semester', False)
                        ])
                    ]
                }
            },
            {
                'order': 3,
                'title': 'Examination Regulations & Malpractice Sanctions',
                'description': 'Conduct in halls, forbidden materials, entry time limits, and disciplinary penalties for malpractice.',
                'minutes': 6,
                'sections': [
                    ('3.1 Examination Hall Entry Protocols', 'Candidates must be present at the examination venue 30 minutes before the scheduled time. No candidate shall be allowed into the examination hall forty-five (45) minutes after the paper has commenced.'),
                    ('3.2 Strict Prohibition of Electronic Devices', 'Possession of mobile phones, smart watches, programmable calculators, or electronic data storage gadgets in the exam hall is strictly prohibited and attracts outright expulsion.')
                ],
                'quiz': {
                    'title': 'Module 3 Quiz: Examination Rules & Integrity',
                    'questions': [
                        ('How many minutes after an examination has commenced is a late candidate completely barred from entry?', [
                            ('15 minutes', False),
                            ('30 minutes', False),
                            ('45 minutes', True),
                            ('60 minutes', False)
                        ]),
                        ('What is the standard penalty for possessing an active mobile phone inside the examination hall?', [
                            ('A verbal warning', False),
                            ('Deduction of 5 marks', False),
                            ('Expulsion / Rustication by University Senate Disciplinary Committee', True),
                            ('Cleaning the examination hall', False)
                        ])
                    ]
                }
            },
            {
                'order': 4,
                'title': 'Student Code of Conduct & Campus Discipline',
                'description': 'Dress code, harassment policies, hostel residence rules, and student club regulations.',
                'minutes': 5,
                'sections': [
                    ('4.1 University Dress Code', 'Northwest University maintains a modest, decent, and professional dress code reflecting Northern Nigerian cultural heritage and academic dignity. Indecent, provocative, or gang-associated attire is strictly prohibited.'),
                    ('4.2 Prohibition of Secret Cults and Unregistered Clubs', 'Membership in any unregistered club, secret society, or cult is totally forbidden by Nigerian federal law and university statutes, carrying instant expulsion and handover to law enforcement agencies.')
                ],
                'quiz': {
                    'title': 'Module 4 Quiz: Conduct & Campus Life',
                    'questions': [
                        ('Which of the following is strictly banned on all Northwest University campuses?', [
                            ('Academic revision groups', False),
                            ('Secret societies and unregistered cults', True),
                            ('Sports clubs', False),
                            ('Departmental student associations', False)
                        ])
                    ]
                }
            },
            {
                'order': 5,
                'title': 'Student Affairs Division, Hostels & Welfare Services',
                'description': 'Hostel allocation, clinic facilities, guidance and counselling, sports, and certificate clearance.',
                'minutes': 5,
                'sections': [
                    ('5.1 Role of the Student Affairs Division', 'The Student Affairs Division is the central university unit dedicated to student welfare, orientation, hostel accommodation, non-academic dispute resolution, and issuing character clearance.'),
                    ('5.2 Handbook Certification Clearance', 'Before obtaining official student clearance and graduating, every undergraduate must demonstrate completion of the Student Handbook orientation program with approved verification from Student Affairs.')
                ],
                'quiz': {
                    'title': 'Module 5 Quiz: Student Affairs & Clearance',
                    'questions': [
                        ('Which university division is officially responsible for student welfare, hostels, and handbook clearance?', [
                            ('Works and Physical Planning', False),
                            ('Student Affairs Division', True),
                            ('Bursary Department', False),
                            ('Audit Unit', False)
                        ])
                    ]
                }
            }
        ]

        for m_data in modules_data:
            mod, _ = Module.objects.get_or_create(
                order=m_data['order'],
                defaults={
                    'title': m_data['title'],
                    'description': m_data['description'],
                    'estimated_minutes': m_data['minutes'],
                    'is_published': True
                }
            )
            for s_idx, (s_title, s_content) in enumerate(m_data['sections'], 1):
                Section.objects.get_or_create(
                    module=mod,
                    order=s_idx,
                    defaults={'title': s_title, 'content': s_content}
                )

            quiz_info = m_data['quiz']
            quiz, _ = Quiz.objects.get_or_create(
                module=mod,
                defaults={'title': quiz_info['title'], 'pass_percentage': 70.00}
            )

            for q_idx, (q_text, options) in enumerate(quiz_info['questions'], 1):
                q, _ = Question.objects.get_or_create(
                    quiz=quiz,
                    order=q_idx,
                    defaults={'text': q_text}
                )
                labels = ['A', 'B', 'C', 'D']
                for opt_idx, (opt_text, is_corr) in enumerate(options):
                    Option.objects.get_or_create(
                        question=q,
                        label=labels[opt_idx],
                        defaults={'text': opt_text, 'is_correct': is_corr}
                    )

        self.stdout.write(self.style.SUCCESS(f"Seeded {len(modules_data)} authentic handbook modules with sections and 70% quizzes."))

        # 5. Seed a few foundational courses for each department
        sample_courses = [
            ('SEN', 'SEN 201', 'Object-Oriented Programming I', '200L', 'Harmattan', 3, 'Principles of object-oriented design using Java/Python.'),
            ('SEN', 'SEN 203', 'Software Engineering Fundamentals', '200L', 'Harmattan', 2, 'Software development life cycles, requirements analysis and Agile models.'),
            ('CSC', 'CMP 205', 'Computer Architecture & Organization', '200L', 'Harmattan', 3, 'Von Neumann architecture, machine instructions, registers, ALU.'),
            ('CYB', 'CYB 104', 'Fundamentals of Cybersecurity', '100L', 'Harmattan', 2, 'Cyber threats, confidentiality, integrity, availability, authentication.'),
            ('CYB', 'CYB 204', 'Python Programming for Security', '200L', 'Rain', 2, 'Scripting, socket programming, packet inspection in Python.'),
            ('CYB', 'CYB 208', 'Fundamentals of Computer Networking', '200L', 'Rain', 3, 'OSI model, TCP/IP, IP addressing, routing and switches.'),
            ('ICT', 'ICT 201', 'Web Technologies & Application Development', '200L', 'Harmattan', 3, 'Client-server architecture, HTML5, CSS, modern JavaScript frameworks.')
        ]

        for dept_code, c_code, c_title, c_lvl, c_sem, c_units, c_syn in sample_courses:
            Course.objects.get_or_create(
                code=c_code,
                defaults={
                    'department': dept_objs[dept_code],
                    'title': c_title,
                    'level': c_lvl,
                    'semester': c_sem,
                    'credit_units': c_units,
                    'synopsis': c_syn
                }
            )
        self.stdout.write(self.style.SUCCESS(f"Seeded {len(sample_courses)} courses across all 4 computing departments."))
        self.stdout.write(self.style.SUCCESS("Database seeding completed successfully!"))

