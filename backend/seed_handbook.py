"""
HandbookNUK - 15-Module Student Handbook & Quiz Seeder
Sources:
  1. Courses Curriculum/STUDENT AFFAIRS DIVISION input.docx
  2. Courses Curriculum/bsc_cybersecurity_students_handbook_2024.docx
     (General University & Faculty of Computing regulations only;
      department-specific Cybersecurity sections are excluded.)

Separation of Concerns:
  - Modules 1-2: Orientation & Institutional Governance (accessible via Temporary ID)
  - Modules 3-15: Matriculated Student Regulations, Academic/Exam Rules,
                  Hostel Life, Conduct, Campus Governance & NYSC
  - Each module ends with 6 multiple-choice questions (<= 10 per module)
    enforcing Bloom's 70% Mastery Rule.
"""

import os
import sys
import django

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from django.db import transaction
from accounts.models import StudentProfile
from handbook.models import Module, Section, Quiz, Question, Option, StudentProgress
from gamification.models import Badge


BADGES_DATA = [
    {
        'code': 'FIRST_STEP',
        'name': 'Freshman Initiate',
        'description': 'Completed Module 1 of the University Student Handbook.',
        'icon_name': 'school',
        'xp_value': 25,
    },
    {
        'code': 'EXAM_ACE',
        'name': 'Examination Ace',
        'description': 'Achieved 100% mastery on Module 3 assessment.',
        'icon_name': 'ribbon',
        'xp_value': 50,
    },
    {
        'code': 'STREAK_3',
        'name': '3-Day Quest Streak',
        'description': 'Maintained active handbook study across 3 consecutive days.',
        'icon_name': 'flame',
        'xp_value': 30,
    },
    {
        'code': 'HANDBOOK_SCHOLAR',
        'name': 'Handbook Master',
        'description': 'Completed all 15 Handbook modules with >=70% mastery.',
        'icon_name': 'trophy',
        'xp_value': 100,
    },
]


QUESTION_EXPLANATIONS = {
    # Module 1
    (1, 1): 'Northwest University, Kano (Yusuf Maitama Sule University, Kano) was established in 2012 as an IT-driven University owned by the Kano State Government.',
    (1, 2): 'The City Campus is located at Gidan Ado Bayero, Kofar Nassarawa, Kano, while the Permanent Site is along Kabuga–Kofar Ruwa Road.',
    (1, 3): 'On the University Crest, Loaded Camels signify entrepreneurship, whereas the Open Book represents scholarship and the Red Cap signifies hard work.',
    (1, 4): 'The official colours of the University as specified in Part I of the handbook are Green and Brown.',
    (1, 5): 'The official motto of the University is "Knowledge for Self-Reliance and Development".',
    (1, 6): 'On the University Crest, The Red Cap signifies hard work.',
    # Module 2
    (2, 1): 'The Governing Council is the supreme governing body with powers of general control and superintendence over policy, finances, and property.',
    (2, 2): 'The Vice-Chancellor serves as the Chairman of the University Senate, which manages all academic affairs.',
    (2, 3): 'Under the Registry Department, the Academic Division is responsible for student admissions and graduations.',
    (2, 4): 'The Registrar is the principal administrative officer responsible for the day-to-day administrative running of the University.',
    (2, 5): 'The Student Affairs Division administers non-academic student welfare, halls of residence, discipline, clubs, and NYSC mobilization.',
    (2, 6): 'The Chancellor chairs the Convocation, which serves as the forum for interaction between the University and its alumni.',
    # Module 3
    (3, 1): 'Returning students must complete registration within two (2) weeks of commencement; registering after two weeks attracts a late registration fee.',
    (3, 2): 'A returning student who fails to register within four (4) weeks is barred and deemed to have withdrawn unless Senate approves suspension of studies.',
    (3, 3): 'An applicant becomes a bona fide student only after taking the Matriculation Oath, signing the Matriculation Register, and receiving a Matriculation Number.',
    (3, 4): 'Handbook Section 2.7 states that no registration is allowed for any student after Matriculation Day.',
    (3, 5): 'To replace a lost ID Card, a student must write officially to the Registrar through the Dean, Student Affairs, and pay the replacement dues at the Bursary.',
    (3, 6): 'Expelled or withdrawn students are required to surrender their Student Identity Card to the Student Affairs Officer.',
    # Module 4
    (4, 1): 'A registered undergraduate student is permitted to borrow a regular library book for a period of one (1) week.',
    (4, 2): 'Library users must not attempt to re-shelf books; once taken off the shelves, consulted books must be left on the reading tables.',
    (4, 3): 'Reserve Unit materials borrowed overnight must be returned by 8:00 am the next day.',
    (4, 4): 'Loaning a clinic/ID card to another person results in confiscation of the card and an appropriate fine before release.',
    (4, 5): 'Catering services on campus are rendered by private caterers on a pay-as-you-eat basis.',
    (4, 6): 'Students who fail to return borrowed University sports equipment on time must pay the full cost of replacing the equipment.',
    # Module 5
    (5, 1): 'Each semester lasts 18 weeks: 1 week for registration, 15 weeks for lectures, and 2 weeks for examinations.',
    (5, 2): 'Students in the Faculty of Computing are expected to pass a minimum of 10 credit units of General Studies (GST) courses.',
    (5, 3): 'Computing students complete 12 weeks of SIWES in 200-level and 12 weeks in 300-level long vacations, totalling 24 weeks.',
    (5, 4): 'The Add/Drop process (including returning endorsed forms) must be completed within three (3) weeks of the commencement of lectures.',
    (5, 5): 'A student can neither add nor drop a course once more than 20% of the course has been covered.',
    (5, 6): 'For a 4-year UTME degree programme, the permitted duration is a minimum of 8 semesters and a maximum of 12 semesters.',
    # Module 6
    (6, 1): 'A student must have at least a 75% attendance record to be eligible to sit for an examination in a course.',
    (6, 2): 'A student cannot earn credit in an unregistered course; if they sit for its exam, the result is cancelled.',
    (6, 3): 'Where it is established that a student falsified their entry qualification, the student shall be expelled from the University.',
    (6, 4): 'If a student falls ill during or up to 3 days before an examination, they must obtain a sick-leave certificate within 24 hours.',
    (6, 5): 'If a student chooses to sit for an examination during authorized sick leave, no subsequent appeal for failure will be entertained.',
    (6, 6): 'Official semester examination results may only be released after formal approval by the University Senate.',
    # Module 7
    (7, 1): 'A student whose CGPA falls below 1.50 at the end of any session is placed on Academic Probation for one session.',
    (7, 2): 'Failure to attain a CGPA of at least 1.50 after a one-session probation period leads to recommended Withdrawal from the University.',
    (7, 3): 'Withdrawn students may reapply fresh via JAMB, but cannot transfer or claim any credits earned in the previous programme.',
    (7, 4): 'Failure to attend classes for more than 30 consecutive days without approved medical or other grounds is a ground for withdrawal.',
    (7, 5): 'A Last Chance student needing only one course to graduate qualifies for a Concessional Pass (CP) if they scored between 30% and 44%.',
    (7, 6): 'Senate-approved degree certificates carry the Common Seal of the University and are signed by the Vice-Chancellor and the Registrar.',
    # Module 8
    (8, 1): 'A staff member who reports a case of examination malpractice is barred from sitting on the Faculty or Senate Committee considering that case.',
    (8, 2): 'Impersonation and using unauthorized materials/phones during examinations fall under offences punishable by expulsion.',
    (8, 3): 'Copying from a colleague without their knowledge ("graffing") attracts cancellation of the examination paper.',
    (8, 4): 'Refusing to submit oneself for search by an invigilator of the same sex attracts rustication for one semester.',
    (8, 5): 'Submitting a final year project written by someone else attracts expulsion from the University and an "F" grade in the project.',
    (8, 6): 'Students sanctioned by Senate for academic misconduct may appeal directly to Senate (reviewed by the Senate Appeal Committee on Academic Misconduct).',
    # Module 9
    (9, 1): 'Minor disciplinary cases are handled by the Dean of Student Affairs and Hall Masters before escalation to the SDC.',
    (9, 2): 'The date, time, and venue for an SDC appearance must be communicated to the student at least one (1) week in advance.',
    (9, 3): 'The Students\' Disciplinary Committee (SDC) must submit its recommendations to the Vice-Chancellor within two (2) weeks of sitting.',
    (9, 4): 'Sanctioned students have the right to appeal against an SDC/VC decision to the University Governing Council within two (2) weeks.',
    (9, 5): 'A Restitution Fee is payment made by a student for any lost, damaged, or defaced University or personal property.',
    (9, 6): 'Individual student problems concerning Halls of Residence must be referred to the Hall Authorities in the first instance.',
    # Module 10
    (10, 1): 'Cultism/secret society activities are strictly forbidden and attract immediate expulsion from the University.',
    (10, 2): 'Peaceful demonstrations require written notice to reach the Registrar at least 24 hours before the demonstration begins.',
    (10, 3): 'Demonstrations are strictly prohibited in Staff Residential Areas and when directed against individual members of the University community.',
    (10, 4): 'Any student found guilty of Gross Misconduct (such as firearms possession or forging an ID card) shall be expelled.',
    (10, 5): 'Major Misconduct (such as sexual harassment or defacing library books) attracts 2-year rustication (plus result cancellation if exam-related).',
    (10, 6): 'Pasting posters, making inscriptions, or driving nails into walls results in eviction from the Hall of Residence plus a repainting surcharge.',
    # Module 11
    (11, 1): 'While the Student Affairs Secretary/Accommodation Officer handles hostel allocation, the Hall Administrator effects specific room allocation.',
    (11, 2): 'Each resident student must submit two (2) recent passport photographs to the Hall Administrator upon registration.',
    (11, 3): 'Room or hall transfers during a session are permitted only in isolated cases, such as on medical grounds.',
    (11, 4): 'Squatting is prohibited; the right to occupy an allocated room is strictly non-transferable.',
    (11, 5): 'A student who voluntarily withdraws from the Hall or University mid-semester is not entitled to any rent refund.',
    (11, 6): 'Allocated students are permitted to move into their rooms a day before the beginning of each semester.',
    # Module 12
    (12, 1): 'Any electrical equipment owned by a student must be registered with the Hall Administrator within three (3) days of acquisition.',
    (12, 2): 'Cooking inside hostel rooms or corridors is strictly prohibited; violators lose their bed space.',
    (12, 3): 'Female students may receive visitors at the hostels between 9:00 am and 6:00 pm (male hostels disallow visitors after 9:00 pm).',
    (12, 4): 'Entering an opposite-sex hostel room attracts loss of bed space and rustication on a first offence (and withdrawal on a second offence).',
    (12, 5): 'No student may roam about on campus after 12:00 midnight unless on academic purpose inside a classroom or lecture theatre.',
    (12, 6): 'Students who fail to vacate rooms and surrender keys at session end lose bed space for two semesters.',
    # Module 13
    (13, 1): 'A dress is decent if and only if it covers the body from shoulders to below the knees, is not transparent, and is not tight.',
    (13, 2): 'Dark glasses and goggles are prohibited in lecture rooms and hostels; only medically recommended glasses are allowed.',
    (13, 3): 'Tattered jeans and jeans with holes are explicitly prohibited under the University Dress Code.',
    (13, 4): 'Students must not wear attire that makes it impossible to wear laboratory coats or participate actively in practicals.',
    (13, 5): 'Officials are empowered to refuse service and send dress code violators out of lecture rooms, exam halls, laboratories, or workshops.',
    (13, 6): 'Persistent dress code violators may be presented to the Students\' Disciplinary Committee (SDC) for appropriate punishment.',
    # Module 14
    (14, 1): 'A student with a CGPA less than 3.0 cannot lead or contest office in any union, club, or association.',
    (14, 2): 'Driving of Students\' Union vehicles by any student is strictly prohibited.',
    (14, 3): 'Permission from the Dean of Student Affairs must be sought at least two (2) days before using a Union vehicle outside Kano.',
    (14, 4): 'Clearance must be sought from the Dean, Student Affairs before soliciting donations within or outside the University.',
    (14, 5): 'After manuscript vetting, 7 copies of a student publication must be deposited with the Student Affairs Officer 24 hours before circulation.',
    (14, 6): 'The Vice-Chancellor has the prerogative to suspend, dissolve, or proscribe any student society or club violating University aims.',
    # Module 15
    (15, 1): 'Any student body wishing to use University premises for a standard event must apply to the Dean, Student Affairs at least 48 hours in advance.',
    (15, 2): 'Applications for campus events involving external participants must be submitted at least two (2) weeks in advance with a detailed programme.',
    (15, 3): 'Students are forbidden from engaging in trading, patronizing hawkers, or admitting hawkers into hostels or academic buildings.',
    (15, 4): 'The handbook explicitly states that University employees are not subject to orders from students.',
    (15, 5): 'Nigerian graduates who are above 30 years of age on graduation are exempted from NYSC service.',
    (15, 6): 'While Army, Police, SSS, DIS, NSO, and NIA personnel are exempted, Customs, Immigration, and FRSC officers are NOT exempted from NYSC.',
}


MODULES_DATA = [
    {
        'order': 1,
        'title': 'University Heritage, Vision, Mission & Crest',
        'description': 'History, ownership, campus locations, crest symbolism, motto, mission, vision, and statutory objectives of the University.',
        'estimated_minutes': 8,
        'sections': [
            (
                'History, Ownership & Campuses',
                'Northwest University, Kano (also known as Yusuf Maitama Sule University, Kano) was established in 2012 as an IT-driven institution solely owned by the Kano State Government. Its name reflects the interconnectedness and interdependence among states in the Northwest geo-political zone.\n\n'
                'Campuses & Official Contacts:\n'
                '• City Campus: Gidan Ado Bayero, Kofar Nassarawa, Kano.\n'
                '• Permanent Site: Along Kabuga–Kofar Ruwa Road, Kano.\n'
                '• Official Website & Email: https://www.yumsuk.edu.ng | academic@yumsuk.edu.ng.'
            ),
            (
                'The University Crest, Motto & Colours',
                'The University Crest embodies six symbolic features:\n'
                '1. Map of the North-West Geopolitical Zone (with Kano highlighted in a pyramid-like feature).\n'
                '2. An Open Book — representing scholarship.\n'
                '3. Loaded Camels — signifying entrepreneurship.\n'
                '4. Scattered Vegetation — reflecting the Savannah vegetation.\n'
                '5. The Red Cap — signifying hard work.\n'
                '6. Seven Stars — depicting the seven Northwest states.\n\n'
                'Motto: "Knowledge for Self-Reliance and Development"\n'
                'Official University Colours: Green and Brown.'
            ),
            (
                'Mission, Vision & Statutory Objectives',
                'Mission: To provide educational training, research, and community service for development, taking cognizance of the cultural heritage of the host community.\n\n'
                'Vision: To be a world-class citadel of learning that provides practical education directed towards training highly knowledgeable, skilled, and disciplined citizens.\n\n'
                'Core Objectives: Promote scholarship and multidisciplinary research, equip students with entrepreneurship skills to become job creators rather than job seekers, map academic studies to real-life skills, and promote sound moral principles, ethics, and national unity.'
            ),
        ],
        'quiz': [
            ('In what year was the University established by the Kano State Government?', ['2010', '2012', '2015', '2018'], 1),
            ('Where is the City Campus located?', ['Along Kabuga–Kofar Ruwa Road', 'Gidan Ado Bayero, Kofar Nassarawa, Kano', 'Bompai Industrial Area', 'Sabon Gari, Kano'], 1),
            ('On the University Crest, what do the Loaded Camels signify?', ['Scholarship', 'Hard work', 'Entrepreneurship', 'Savannah vegetation'], 2),
            ('What are the official colours of the University?', ['Blue and White', 'Green and Gold', 'Green and Brown', 'Red and Black'], 2),
            ('What is the official motto of the University?', ['Excellence and Service', 'Knowledge for Self-Reliance and Development', 'Learning for Leadership', 'Truth and Integrity'], 1),
            ('Which symbol on the University Crest signifies hard work?', ['An Open Book', 'Seven Stars', 'The Red Cap', 'Loaded Camels'], 2),
        ],
    },
    {
        'order': 2,
        'title': 'University Governance, Authorities & Administrative Structure',
        'description': 'Statutory governing bodies (Council, Senate, Congregation, Convocation, Faculty Boards) and central administrative divisions.',
        'estimated_minutes': 10,
        'sections': [
            (
                'Statutory Authorities of the University',
                'Academic and administrative control is exercised through five statutory bodies:\n'
                '1. The Council: Supreme governing body with general control over policy, finances, and property (chaired by the Pro-Chancellor, with the Registrar as Secretary).\n'
                '2. The Senate: Responsible for managing all academic affairs (chaired by the Vice-Chancellor).\n'
                '3. The Congregation: Discusses matters affecting overall University well-being and advises Council or Senate (senior degree-holding staff).\n'
                '4. The Convocation: Forum for interaction between the University and its alumni (chaired by the Chancellor).\n'
                '5. Faculty Boards: Make decisions on faculty academic affairs and submit recommendations to Senate (chaired by the respective Deans).'
            ),
            (
                'Central Administration: VC Office, Registry & Bursary',
                '• Office of the Vice-Chancellor: Nerve centre of the University, headed by the Vice-Chancellor as Chief Executive and Academic Officer. Oversees the Deputy Vice-Chancellor, Academic Planning Unit, Physical Planning & Maintenance, Security Directorate, and MIS Unit.\n'
                '• The Registry Department: Headed by the Registrar (principal administrative officer), handling admissions, graduations (Academic Division), staff matters (Establishment Division), and official publications.\n'
                '• The Bursary Department: Headed by the Bursar, managing investments, budgets, student accounts, payroll, and annual audits.'
            ),
            (
                'Student Affairs Division Mandate',
                'Headed by the Dean of Student Affairs (assisted by a Deputy Dean and Administrative Secretary), the Student Affairs Division manages non-academic student welfare and discipline. Its statutory functions include:\n'
                '• Advising the Vice-Chancellor on student policies and regulations.\n'
                '• Administering halls of residence, dining halls, sports, and cultural activities.\n'
                '• Supervising scholarships, bursaries, career guidance, and counselling.\n'
                '• Registering and regulating student clubs, societies, publications, and Student Union activities.\n'
                '• Handling student discipline and NYSC mobilization for prospective graduates.'
            ),
        ],
        'quiz': [
            ('Which statutory body has general control over the policy, finances, and property of the University?', ['The Senate', 'The Governing Council', 'The Convocation', 'The Faculty Board'], 1),
            ('Who chairs the University Senate?', ['The Pro-Chancellor', 'The Registrar', 'The Vice-Chancellor', 'The Dean of Student Affairs'], 2),
            ('Which unit under the Registry is responsible for student admissions and graduation?', ['Establishment Division', 'Academic Division', 'Information & Publications Division', 'Bursary Control Unit'], 1),
            ('Who serves as the principal administrative officer responsible for the day-to-day running of the University?', ['The Bursar', 'The University Librarian', 'The Registrar', 'The Pro-Chancellor'], 2),
            ('Which division is responsible for non-academic student welfare, hostel administration, and NYSC mobilization?', ['Academic Planning Unit', 'Student Affairs Division', 'MIS Unit', 'Establishment Division'], 1),
            ('Who chairs the Convocation forum for University-alumni interaction?', ['The Chancellor', 'The Pro-Chancellor', 'The Vice-Chancellor', 'The Dean'], 0),
        ],
    },
    {
        'order': 3,
        'title': 'Student Registration, Matriculation, Orientation & ID Cards',
        'description': 'Central and departmental registration deadlines, late fees, matriculation oath requirements, orientation, and Identity Card regulations.',
        'estimated_minutes': 9,
        'sections': [
            (
                'Registration Guidelines & Deadlines',
                'All admitted and returning students must pay prescribed fees and complete central and departmental registration at the beginning of each session, submitting documents (BPS, CRF, personal data form) to their Level Coordinator. Fresh 100L students document with the Deputy Dean; Direct Entry students document with the Sub-Dean.\n\n'
                'Strict Timelines:\n'
                '• Returning students must register within two (2) weeks of commencement; registration after two weeks attracts a late registration fee.\n'
                '• Failing to register within four (4) weeks bars registration, and the student is deemed withdrawn unless Senate approves suspension of studies.\n'
                '• Fresh students must complete registration within two (2) weeks after central registration closes or risk late fees / forfeiture of admission.\n'
                '• Fees paid are non-refundable unless genuine reasons are approved by University Management.'
            ),
            (
                'Matriculation & Orientation Programmes',
                '• Matriculation: All properly registered fresh students must attend the Matriculation Ceremony on the date set by Senate, take the Matriculation Oath administered by the Registrar, sign the Matriculation Register, and receive a Matriculation Number.\n'
                '• Bona Fide Status: An applicant becomes a bona fide student ONLY after taking the Oath, signing the register, and being allotted a Matriculation Number. No registration is permitted after Matriculation Day.\n'
                '• Orientation: University and Departmental orientations hold at session start to familiarize new students with regulations, facilities, and academic responsibilities.'
            ),
            (
                'Student Identity Card Regulations',
                '• Every bona fide student is issued a Student Identity Card valid for the duration specified.\n'
                '• Students must carry their ID Card at all times and present it on demand by authorized University officials; key facilities (Library, Clinic, Examination Halls) require it.\n'
                '• Lost ID Cards must be reported by writing officially to the Registrar through the Dean, Student Affairs, with replacement dues paid at the Bursary.\n'
                '• Any student expelled or withdrawn must surrender their ID Card to the Student Affairs Officer.'
            ),
        ],
        'quiz': [
            ('Within how many weeks must returning students complete registration before late fees apply?', ['1 week', '2 weeks', '3 weeks', '4 weeks'], 1),
            ('What happens to a returning student who fails to register within four (4) weeks of commencement?', ['Automatic promotion', 'Deemed to have withdrawn unless Senate approves suspension', 'Allowed to pay double next semester', 'Transferred to another department'], 1),
            ('When does an applicant officially become a bona fide student of the University?', ['After paying JAMB fees', 'After taking the Matriculation Oath, signing the register, and receiving a Matriculation Number', 'After attending the first lecture', 'After receiving a hostel room'], 1),
            ('Is registration allowed after Matriculation Day?', ['Yes, with a fine', 'Yes, within one month', 'No, no registration is allowed after Matriculation Day', 'Only for Direct Entry students'], 2),
            ('Through which officer must a student write to the Registrar to replace a lost ID Card?', ['Hall Porter', 'Dean, Student Affairs', 'University Librarian', 'Level Coordinator'], 1),
            ('What must an expelled or withdrawn student do with their Student Identity Card?', ['Keep it as a souvenir', 'Give it to a friend', 'Surrender it to the Student Affairs Officer', 'Return it to the Clinic'], 2),
        ],
    },
    {
        'order': 4,
        'title': 'Academic Support Units: Library, Clinic & Campus Welfare',
        'description': 'University Library rules and loan limits, University Clinic registration, Places of Worship, Career Guidance, Catering, and Sports.',
        'estimated_minutes': 9,
        'sections': [
            (
                'University Library & E-Library Regulations',
                'The University Library (conventional + e-library with 72 terminals and databases such as AGORA, HINARI, JSTOR, and ScienceDirect) is headed by the University Librarian.\n'
                '• Opening Hours (Semester): Mon–Thu 9:00am–6:00pm; Fri 9:00am–12:00pm & 2:00pm–6:00pm; Sat 10:00am–2:00pm.\n'
                '• Registration & Loans: Valid until graduation once endorsed by HOD. Registered undergraduates may borrow books for one (1) week (Reserve items overnight must be returned by 8:00am).\n'
                '• Strict Library Rules: ID card required for entry; no briefcases/handbags inside; no eating, drinking, smoking, spitting, or group discussions; do NOT re-shelf books (leave them on tables); all books/papers must be inspected by Library Security on exit.'
            ),
            (
                'University Clinic & Places of Worship',
                '• University Clinic: Headed by the Director of Health. Students must present their own ID card at every visit.\n'
                '• Card Loaning Prohibition: No student may loan their clinic/ID card to another person. Offenders face card confiscation and an appropriate fine.\n'
                '• Places of Worship: Suitable facilities are provided on campus to support spiritual development and ethical values.'
            ),
            (
                'Career Guidance, Catering & Sports Units',
                '• Career Guidance & Counselling Unit: Assists with scholarships, bursaries, vocational counselling, personal/social problems, and employer linkages.\n'
                '• Catering Services: Operated by private caterers on a pay-as-you-eat basis (Breakfast 7:00–10:00am; Lunch 12:00–2:30pm; Dinner 6:00–9:00pm).\n'
                '• Sports Unit: Affiliated with NUGA, NUSSA, and WAUG. Every student is expected to participate in at least one sport. Borrowed sports equipment must be returned at semester end or replaced at full cost.'
            ),
        ],
        'quiz': [
            ('For how long is a registered undergraduate student permitted to borrow a regular library book?', ['24 hours', '1 week', '1 month', '1 semester'], 1),
            ('What should a student do with library books after consulting them on the shelves?', ['Put them back on the shelf', 'Leave them on the reading tables', 'Take them out without inspection', 'Hide them in a briefcase'], 1),
            ('By what time must overnight Reserve Unit library books be returned the next day?', ['8:00 am', '10:00 am', '12:00 pm', '2:00 pm'], 0),
            ('What is the penalty for loaning your ID/Clinic card to someone else to receive clinic services?', ['Verbal caution only', 'Card confiscation and an appropriate fine', 'Free medical checkup', 'Automatic hostel allocation'], 1),
            ('How are University Catering Services operated?', ['Free for all students', 'Pay-as-you-eat via private caterers', 'Included in tuition automatically', 'Weekend-only service'], 1),
            ('What happens if a student fails to return borrowed University sports equipment on time?', ['They pay a small token of 100 Naira', 'They pay the full cost of replacement', 'Nothing happens', 'They are expelled immediately'], 1),
        ],
    },
    {
        'order': 5,
        'title': 'Faculty Academic System, Credit Loads, SIWES & Add/Drop',
        'description': 'Semester & Course Credit System, Faculty Common Courses, 24-week SIWES industrial training, Add/Drop rules, credit limits, and degree duration.',
        'estimated_minutes': 10,
        'sections': [
            (
                'Semester System, Credit Units & Common Faculty Courses',
                'Northwest University operates an 18-week semester system (1 week registration, 15 weeks lectures, 2 weeks examinations) under the Course Credit System.\n'
                '• 1 Credit Unit = 1 hour of lecture or 2–3 hours of tutorial/lab/workshop per week per semester.\n'
                '• All Faculty of Computing students complete common foundational courses: Basic Sciences (Mathematics/Physics), Faculty Computing Courses (COS), Entrepreneurship, General Studies (minimum 10 GST units), and SIWES.'
            ),
            (
                'SIWES (Students Industrial Work Experience Scheme)',
                'Computing students must complete 24 weeks of mandatory industrial attachment across two long vacations (12 weeks at 200-level [course code *299] and 12 weeks at 300-level [course code *399], each 3 credit units).\n'
                'Completion requires:\n'
                '1. Working successfully in industry for the specified period.\n'
                '2. Submitting a Work Report to the coordinating office.\n'
                '3. Presenting a seminar on the industrial training experience.'
            ),
            (
                'Sequential Registration, Add/Drop & Credit Load Limits',
                '• Sequential & Carry-Over Rule: Students must register failed/missed lower-level courses before higher-level ones. Passed courses cannot be repeated.\n'
                '• Add/Drop Process: Collect form from MIS after paying fees, get Level Coordinator and HOD/Faculty endorsement, and submit within three (3) weeks of semester lecture start. You CANNOT add or drop a course once >20% of it has been covered.\n'
                '• Credit Loads: Minimum 15 credits/semester (30/session); Maximum 24 credits/semester (sessional max = level minimum + 6 credits, up to 40 for spill-over).\n'
                '• Programme Duration: UTME 4-year degree = min 8 semesters, max 12 semesters; Direct Entry = min 6 semesters, max 10 semesters (transfer students must spend at least 3 sessions).'
            ),
        ],
        'quiz': [
            ('How many weeks does a standard University semester last (registration + lectures + exams)?', ['12 weeks', '15 weeks', '18 weeks', '24 weeks'], 2),
            ('What is the minimum number of General Studies (GST) credit units a student must pass?', ['4 units', '6 units', '10 units', '15 units'], 2),
            ('What is the total mandatory SIWES duration across 200L and 300L long vacations?', ['6 weeks', '12 weeks', '24 weeks', '36 weeks'], 2),
            ('Within how many weeks of lecture commencement must the Add/Drop process be completed?', ['1 week', '2 weeks', '3 weeks', '6 weeks'], 2),
            ('When is a student strictly barred from adding or dropping a course?', ['After 10% coverage', 'After more than 20% of the course has been covered', 'After the first day', 'Only during final year'], 1),
            ('What is the maximum number of semesters allowed to complete a 4-year UTME degree?', ['8 semesters', '10 semesters', '12 semesters', '14 semesters'], 2),
        ],
    },
    {
        'order': 6,
        'title': 'Examination Eligibility, Attendance & Absence Regulations',
        'description': 'Core academic definitions, 75% attendance requirement, qualification irregularities, earning credit, travel/sick/maternity leave, and results release.',
        'estimated_minutes': 10,
        'sections': [
            (
                'Attendance Eligibility & Earning Credit',
                '• 75% Attendance Rule: To sit for any examination, a student must be duly registered, have paid fees, completed assignments, and achieved at least 75% attendance.\n'
                '• Unregistered Courses: Sitting for an exam in an unregistered course yields NO credit; the result is cancelled.\n'
                '• Unexcused Absence: Registering for a course and missing its exam without valid reason results in a grade of "F" (Absent).'
            ),
            (
                'Qualification Irregularities & Entry Verification',
                'All entry qualifications are verified (funded by Verification Fees paid at initial registration).\n'
                '• Discrepancies are investigated by the Senate Committee on Students Qualification Irregularities.\n'
                '• If a student falsified entry qualifications, they shall be EXPELLED regardless of whether it affected admission.\n'
                '• If the discrepancy was a verified school error that affected admission, the student is withdrawn; if it did not affect admission, the student is exonerated.'
            ),
            (
                'Absence, Sick Leave, Maternity Leave & Results Notification',
                '• Planned Travel: Apply in writing at least 2 weeks in advance (Faculty Dean for domestic travel; Dean of Student Affairs for international travel).\n'
                '• Sick Leave: If ill within 3 days before or during an exam, obtain a University Clinic or Government Hospital medical certificate within 24 hours. Excuse applications submitted >30 days after the last exam (or after results publication) are NOT considered. Sitting an exam while on sick leave forfeits subsequent appeals.\n'
                '• Maternity Leave: Submit medical certificate with EDD at least 6 weeks prior for 12 weeks dispensation.\n'
                '• Incomplete (I) & Suspension: Senate may grant "I" grade for missed exams or Suspension of Studies (max 1 session, renewable once) for substantial missed coursework.\n'
                '• Results: Official semester results are released only after Senate approval.'
            ),
        ],
        'quiz': [
            ('What minimum class attendance percentage is required to be eligible to sit for an examination?', ['50%', '65%', '75%', '85%'], 2),
            ('What happens if a student writes an exam for a course they did not officially register for?', ['Credit is held until next year', 'The result is cancelled and no credit is earned', 'They pay a fine to keep the grade', 'It counts as an elective'], 1),
            ('What is the punishment if it is established that a student falsified their entry qualifications?', ['Written warning', '1-semester rustication', 'Expulsion from the University', 'Course repetition'], 2),
            ('Within how many hours must a student obtain a sick-leave certificate if they fall ill during an examination?', ['24 hours', '72 hours', '7 days', '14 days'], 0),
            ('What happens if a student chooses to sit for an examination while on approved sick leave?', ['They get automatic bonus marks', 'No subsequent appeal for failure in that exam will be entertained', 'The paper is graded as Pass/Fail', 'They can retake it next week'], 1),
            ('Who must approve semester examination results before they are officially released?', ['The Class Representative', 'The University Senate', 'The Hall Administrator', 'The Bursar'], 1),
        ],
    },
    {
        'order': 7,
        'title': 'Academic Standing: Probation, Withdrawal & Graduation',
        'description': 'CGPA 1.50 probation threshold, seven grounds for academic withdrawal, spill-over/last-chance Concessional Pass, transcripts, and degree awards.',
        'estimated_minutes': 8,
        'sections': [
            (
                'Academic Probation (CGPA < 1.50)',
                'A student whose Cumulative Grade Point Average (CGPA) falls below 1.50 at the end of any academic session is placed on Academic Probation for one session (two semesters) to raise their CGPA to at least 1.50. The Faculty notifies the student in writing, copying the Registrar and Department.'
            ),
            (
                'Grounds for Academic Withdrawal',
                'A Faculty Board recommends Withdrawal to Senate on any of seven grounds:\n'
                '1. Failure to register within the Senate-approved timeframe.\n'
                '2. Failure to achieve a CGPA of at least 1.50 after a probation session.\n'
                '3. Failure rate so severe that graduation is mathematically impossible within remaining time even at maximum credit load.\n'
                '4. Unapproved absence from classes exceeding 30 consecutive days.\n'
                '5. Failure to complete degree requirements within maximum permitted semesters.\n'
                '6. Failure to sit for an entire semester\'s examinations without admissible reason.\n'
                '7. Failure to satisfy other Senate-approved Faculty regulations.\n\n'
                'Note: Withdrawn students may reapply fresh via JAMB, but CANNOT transfer any previously earned credits.'
            ),
            (
                'Spill-Over, Concessional Pass (CP), Transcripts & Degrees',
                '• Spill-Over & Last Chance: Undergraduate programmes allow two spill-over years; Spill-Over Year Two is the "Last Chance".\n'
                '• Concessional Pass (CP): Senate may grant CP to a Last Chance student needing ONLY ONE course to graduate, provided they scored between 30% and 44% in that course (excludes Law and Medicine).\n'
                '• Transcripts & Certificates: Student copies of transcripts are non-official; official transcripts are sent directly to institutions upon fee payment. Degree certificates carry the University Common Seal signed by the Vice-Chancellor and Registrar.'
            ),
        ],
        'quiz': [
            ('Below what CGPA is a student placed on Academic Probation at the end of a session?', ['1.00', '1.50', '2.00', '2.50'], 1),
            ('What happens if a student still has a CGPA below 1.50 after one probation session?', ['Placed on a second probation automatically', 'Recommended for Withdrawal from the University', 'Given a Concessional Pass', 'Awarded a Diploma'], 1),
            ('Can a student withdrawn on academic grounds transfer old credits if readmitted via JAMB?', ['Yes, all credits transfer', 'Yes, only 100L credits', 'No, previously earned credits cannot be claimed', 'Only with HOD permission'], 2),
            ('After how many consecutive days of unapproved absence from classes is a student recommended for withdrawal?', ['7 days', '14 days', '30 days', '60 days'], 2),
            ('What score range qualifies a Last Chance student for a Concessional Pass (CP) in their single remaining course?', ['0%–29%', '30%–44%', '45%–49%', '50%–59%'], 1),
            ('Which two principal officers sign official Senate-approved Degree Certificates?', ['Dean and HOD', 'Vice-Chancellor and Registrar', 'Bursar and Librarian', 'Pro-Chancellor and Dean of Student Affairs'], 1),
        ],
    },
    {
        'order': 8,
        'title': 'Examination Malpractice, Investigation & Sanctions',
        'description': 'Hall vicinity rules, malpractice investigation procedure, expulsion/rustication/warning offences, project plagiarism, and Senate appeal rights.',
        'estimated_minutes': 10,
        'sections': [
            (
                'Scope & Investigation of Examination Malpractice',
                'The vicinity of an examination hall (including toilets and hostels during exams) is treated as part of the exam hall, and offences committed by NUK students at other institutions are punishable as if committed on campus.\n\n'
                'Investigation Procedure:\n'
                '• Invigilators seize exhibits, obtain signed statements, and allow the student to finish the exam if no disturbance occurs.\n'
                '• The Faculty Committee on Examination Malpractice invites the accused to defend themselves (a reporting staff member CANNOT sit on the committee).\n'
                '• Findings go to the Senate Committee on Examination Malpractice and Leakages, which recommends sanctions to Senate.'
            ),
            (
                'Categories of Examination Offences & Sanctions',
                '• Written Warning / Strong Reprimand: Non-display of ID card, noise making, introducing irrelevant unauthorized materials, writing on question paper, taking phones into hall (unused), failing to sign out.\n'
                '• Cancellation of Paper: Copying without partner\'s knowledge (graffing); speaking/chatting or possessing a GSM/computer during exam despite warning.\n'
                '• Rustication (1 Semester – 1 Academic Session): Refusing same-sex search, oral communication, mutilating/removing blank scripts, collaborated copying, insubordination to invigilator, introducing (without using) relevant materials, repeat minor offence.\n'
                '• Expulsion from the University: Impersonation, exchanging names/numbers on scripts, introducing & using unauthorized materials (papers/phones/tablets), smuggling used scripts, assaulting an invigilator, exam leakage, forging exam documents, or destroying exhibits.'
            ),
            (
                'Project/SIWES Plagiarism & Right of Appeal',
                '• Academic Writing Misconduct: Submitting someone else\'s final year project, resubmitting prior work, or repackaging a project attracts EXPULSION + "F" grade. Substantial plagiarism or data fabrication attracts RUSTICATION + "F" grade.\n'
                '• Staff Involvement: Staff who leak questions, alter marks, or cover up malpractice are reported to the Registrar and Vice-Chancellor.\n'
                '• Right of Appeal: Sanctioned students have the right to fair hearing and may appeal directly to Senate (reviewed by the Senate Appeal Committee on Academic Misconduct).'
            ),
        ],
        'quiz': [
            ('May a staff member who reported an examination malpractice case sit on the Faculty Committee considering that case?', ['Yes, as Chairman', 'Yes, as Secretary', 'No, a reporting staff member shall not sit on the committee', 'Only if the Dean approves'], 2),
            ('Which examination offence attracts EXPULSION from the University?', ['Writing on the question paper', 'Non-display of ID card', 'Impersonation or using unauthorized materials/phones during an exam', 'Failing to sign out after submitting'], 2),
            ('What is the penalty for "graffing" (copying from a colleague without their knowledge)?', ['Written warning', 'Cancellation of paper', 'Expulsion', 'Fine of 500 Naira'], 1),
            ('What is the penalty for refusing to submit oneself for search by an invigilator of the same sex?', ['Written warning', 'Rustication for one semester', 'Cancellation of all courses', 'Reprimand'], 1),
            ('What happens to a student who submits a final year project written by someone else?', ['Asked to rewrite chapter 1', 'Written warning', 'Expulsion and graded "F" in the project', 'Allowed to graduate with pass'], 2),
            ('To which body may a student sanctioned by Senate for academic misconduct submit an appeal?', ['The Hall Porter', 'Directly to Senate (Senate Appeal Committee on Academic Misconduct)', 'The Students\' Union President', 'The Library Committee'], 1),
        ],
    },
    {
        'order': 9,
        'title': 'Student Discipline & Disciplinary Committee Process',
        'description': 'Mandate of the Students\' Disciplinary Committee (SDC), fair-hearing notice timelines, VC decisions, Governing Council appeals, and restitution.',
        'estimated_minutes': 8,
        'sections': [
            (
                'The Students\' Disciplinary Committee (SDC)',
                'Set up by the Vice-Chancellor (who is advised on student discipline), the SDC handles major student disciplinary matters, while minor cases are handled by the Dean of Student Affairs and Hall Masters.\n\n'
                'SDC Responsibilities:\n'
                '• Maintaining law and order among students within and outside the University.\n'
                '• Regulating student conduct in line with University ideals.\n'
                '• Deliberating on disobedience, property damage, rampage, arson, theft, brigandage, and violence.\n'
                '• Resolving student conflicts and submitting resolutions to the Vice-Chancellor for implementation.'
            ),
            (
                'Fair Hearing, Timelines & Appeals',
                '1. Written Defence & Appearance: Charged students must submit a written statement of defence and appear physically before the SDC for oral testimony and cross-examination.\n'
                '2. Advance Notice: Date, time, and venue must be officially communicated at least one (1) week before the sitting.\n'
                '3. Vice-Chancellor\'s Decision: SDC submits recommendations to the Vice-Chancellor within two (2) weeks after sitting. Decisions are communicated to the student, HOD, Faculty Dean, and parents/guardians.\n'
                '4. Appeal Right: Sanctioned students may appeal to the University Governing Council within two (2) weeks of receiving the decision (7 days for expulsion verdicts).'
            ),
            (
                'Restitution, Fines & Handling Student Problems',
                '• Restitution Fee: Mandatory payment for lost, damaged, or defaced University or personal property.\n'
                '• Ejection & Fines: Resident students may be ejected from Halls for a definite period or fined for minor damage.\n'
                '• Channeling Grievances: Hall problems go first to Hall Authorities; general student disputes go to the Dean of Student Affairs. Students must NEVER take the law into their own hands.'
            ),
        ],
        'quiz': [
            ('Who handles minor disciplinary cases before escalation to the SDC?', ['The Bursar', 'The Dean of Student Affairs and Hall Masters', 'The University Librarian', 'The SUG President'], 1),
            ('How far in advance must a student be officially notified of the date, time, and venue of their SDC appearance?', ['24 hours', '3 days', 'At least 1 week', '1 month'], 2),
            ('Within how many weeks after its sitting must the SDC submit its recommendations to the Vice-Chancellor?', ['1 week', '2 weeks', '4 weeks', '6 weeks'], 1),
            ('To which body can a student sanctioned by the SDC appeal?', ['The Hall Porter', 'The University Governing Council', 'The Faculty Examination Officer', 'The Sports Coach'], 1),
            ('What is a "Restitution Fee"?', ['A fee for late registration', 'Payment for lost, damaged, or defaced University/personal property', 'A hostel application fee', 'A library membership fee'], 1),
            ('Where should individual student problems concerning Halls of Residence be referred in the first instance?', ['The Police directly', 'The Hall Authorities', 'The Vice-Chancellor', 'The Bursary'], 1),
        ],
    },
    {
        'order': 10,
        'title': 'Campus Prohibitions & Misconduct Classifications',
        'description': 'Zero-tolerance prohibitions (cultism, alcohol/drugs, violent protests, defacing walls) and Gross, Major, and Minor Misconduct penalties.',
        'estimated_minutes': 9,
        'sections': [
            (
                'Strict Campus Prohibitions',
                '• Secret/Cult Activities: Strictly forbidden. Members or groups resembling cults face immediate EXPULSION and arrest by security agents.\n'
                '• Alcohol & Dangerous Drugs: Consuming, keeping, or bringing alcohol, hemp, cocaine, or intoxicants in hostels or campus attracts SUMMARY DISMISSAL / EXPULSION.\n'
                '• Disturbance of Peace: Fighting, assaulting, abusing, or threatening staff or students attracts expulsion upon proof.\n'
                '• Indiscriminate Posting of Bills: Pasting posters, making inscriptions, or driving nails into hostel/campus walls causes hostel eviction plus a repainting surcharge.\n'
                '• Protests & Demonstrations: Violent protests are strictly prohibited. Peaceful demonstrations require written notice to the Registrar at least 24 hours in advance, and are barred in Staff Residential Areas or against individuals.'
            ),
            (
                'Gross & Major Misconduct Classifications',
                '1. Gross Misconduct (Penalty: EXPULSION):\n'
                '   • Unauthorized possession/use of firearms, dangerous weapons, or explosives.\n'
                '   • Cultism/secret societies, fraud, stealing, rape, arson, dangerous drugs/alcohol.\n'
                '   • Assault leading to grievous bodily harm; forging any document including Student ID Card.\n\n'
                '2. Major Misconduct (Penalty: 2-Year RUSTICATION + result cancellation if exam-related):\n'
                '   • Dishonesty, fighting, mishandling University property, sexual harassment.\n'
                '   • Presenting false credentials; mutilating or defacing University Library books.'
            ),
            (
                'Minor Misconduct Classification',
                '3. Minor Misconduct (Penalty: 1-Year RUSTICATION + result cancellation if exam-related):\n'
                '   • Physical assault (non-grievous).\n'
                '   • Chatting or copying at an examination.\n'
                '   • Gambling within the University community.\n'
                '   • Unauthorized use of another student\'s library borrowing card.\n'
                '   • Unauthorized commercial activities in Halls of Residence or campus.\n'
                '   • Using an official student position to intimidate or bargain for favour.'
            ),
        ],
        'quiz': [
            ('What is the penalty for belonging to or practicing Secret/Cult activities on campus?', ['Written warning', '1-semester rustication', 'Expulsion from the University', 'Hostel fine'], 2),
            ('At least how many hours in advance must written notice be given to the Registrar for a peaceful demonstration?', ['6 hours', '12 hours', '24 hours', '72 hours'], 2),
            ('Where are student demonstrations strictly prohibited even with notice?', ['Lecture theatres', 'Staff Residential Areas and against individuals', 'The sports field', 'The campus gate'], 1),
            ('What is the penalty for any offence classified as Gross Misconduct (e.g., forging an ID card or possessing firearms)?', ['1-year rustication', '2-year rustication', 'Expulsion from the University', 'Reprimand'], 2),
            ('What is the standard penalty for Major Misconduct such as sexual harassment or defacing a library book?', ['Written warning', '2-year rustication', 'Expulsion', 'Loss of sports privileges'], 1),
            ('What happens to a student who drives nails into hostel walls or pastes bills indiscriminately?', ['Free room upgrade', 'Eviction from the Hall of Residence plus a repainting surcharge', 'Verbal praise', '1-week library ban'], 1),
        ],
    },
    {
        'order': 11,
        'title': 'Halls of Residence: Allocation & Room Occupancy Rules',
        'description': 'Priority criteria for hostel allocation, Hall Administrator procedures, and strict conditions of room occupancy (no squatting or transfers).',
        'estimated_minutes': 8,
        'sections': [
            (
                'Priority Guidelines for Room Allocation',
                'The Students\' Welfare Committee allocates available hostel bed spaces based on eight priority criteria:\n'
                '1. Fresh students.\n'
                '2. Final-year undergraduates.\n'
                '3. Indigent students on scholarship.\n'
                '4. Distinguished sportsmen and women.\n'
                '5. Physically handicapped students.\n'
                '6. Foreign students.\n'
                '7. Students from outside Kano metropolis.\n'
                '8. Other bona fide students on a first-come, first-served basis.'
            ),
            (
                'Hostel & Room Allocation Procedures',
                '• Responsibility: The Student Affairs Secretary/Accommodation Officer handles hostel allocation; the Hall Administrator effects specific room allocation.\n'
                '• Documentation: Resident students submit two (2) recent passport photographs and complete relevant forms with the Hall Administrator.\n'
                '• Care & Tenure: Occupants are responsible for University property in their rooms and must remain in their allocated room for the entire session (transfers are permitted only in isolated cases such as medical grounds).'
            ),
            (
                'Conditions of Room Occupancy',
                '• No Squatting: Only officially allocated students have right of occupancy. Squatting or accommodating unauthorized persons is strictly an offence.\n'
                '• Move-In & Fees: Appropriate accommodation fees must be paid before allocation. Students move in one day before semester start through the last day of semester.\n'
                '• Non-Transferable & Non-Refundable: The right to occupy a room is NOT transferable. Students who voluntarily withdraw mid-semester receive NO rent refund.'
            ),
        ],
        'quiz': [
            ('Who is responsible for effecting specific room allocation within a Hall of Residence?', ['The SUG President', 'The Hall Administrator', 'The University Librarian', 'The Chief Security Officer'], 1),
            ('How many recent passport photographs must a resident student submit to the Hall Administrator upon registration?', ['1', '2', '4', '6'], 1),
            ('On what exceptional ground may a student be permitted to transfer from one hostel room to another mid-session?', ['Personal preference', 'Medical grounds', 'Exam preparation', 'Birthday celebrations'], 1),
            ('Is "squatting" or transferring your allocated bed space to another student allowed?', ['Yes, for relatives', 'Yes, if you pay half rent', 'No, occupancy rights are non-transferable and squatting is prohibited', 'Only during weekends'], 2),
            ('What happens to rent if a student voluntarily withdraws from the Hall mid-semester?', ['100% refund', '50% refund', 'No rent refund is granted', 'Transferred to next session'], 2),
            ('When are allocated students allowed to move into their hostel rooms?', ['Two weeks before resumption', 'A day before the beginning of each semester', 'Only after mid-semester', 'Anytime during holidays'], 1),
        ],
    },
    {
        'order': 12,
        'title': 'Hostel Sanitation, Appliances, Visitors & Exit Rules',
        'description': 'Hostel cleanliness, laundry & toilet rules, electrical appliance registration, cooking/pet bans, visitor hours, midnight curfew, and exit security.',
        'estimated_minutes': 9,
        'sections': [
            (
                'Hostel Sanitation & Laundry Rules',
                '• Cleanliness: Rooms must be kept clean and tidy; spitting on walls or floors is prohibited; waste baskets and corridor dustbins must be used.\n'
                '• Plumbing & Toilets: Do not leave taps running or throw hard substances into toilets (only toilet paper). Female hostels must NEVER dispose of sanitary pads in toilets. Report blockages to porters immediately.\n'
                '• Laundry: Wash strictly in designated laundry areas (not corridors) and dry clothes on lawn lines (never on corridor rails).'
            ),
            (
                'Electrical Appliances, Cooking, Pets & Curfew',
                '• Appliances: Any electrical equipment must be registered with the Hall Administrator within three (3) days of acquisition and installed only as authorized (also register electronics with Security Division on arrival).\n'
                '• Cooking: Cooking inside rooms or corridors is strictly prohibited (use hall kitchens); violators lose their bed space.\n'
                '• Pets & Smoking: Pets are banned on campus; the entire campus and hostels are smoking-free zones.\n'
                '• Midnight Curfew: No student may roam the campus after 12:00 midnight unless on academic purpose inside a classroom or lecture theatre.'
            ),
            (
                'Visitors, Opposite-Sex Restrictions & Session Exit',
                '• Visitor Hours: Female hostels allow visitors 9:00am–6:00pm; male hostels disallow visitors after 9:00pm. All visitors must undergo checking and sign the Porter\'s visitors\' book on arrival and departure. Overnight guests are strictly forbidden.\n'
                '• Opposite-Sex Hostel Ban: Male visitors/students may NOT enter female hostel rooms/restricted areas (and vice versa), even if related by blood. 1st offence = loss of bed space + rustication; 2nd offence = withdrawal.\n'
                '• Session Exit: Students must vacate rooms and surrender all keys to Student Affairs at session end or lose bed space for two semesters. The University is not liable for loss/damage to personal property.'
            ),
        ],
        'quiz': [
            ('Within how many days of acquisition must student electrical equipment be registered with the Hall Administrator?', ['24 hours', '3 days', '7 days', '14 days'], 1),
            ('What is the penalty for cooking inside a hostel room or corridor?', ['Written warning', 'Loss of bed space', 'Library suspension', 'Extra exam'], 1),
            ('Up to what time are visitors permitted in female hostels?', ['4:00 pm', '6:00 pm', '9:00 pm', '11:00 pm'], 1),
            ('What is the penalty on a FIRST offence for a male student entering a female hostel room (or vice versa)?', ['Verbal warning', 'Loss of bed space and rustication', 'Fine of 200 Naira', 'Nothing'], 1),
            ('After what time at night is roaming on campus prohibited unless for academic purposes in a classroom/theatre?', ['9:00 pm', '10:00 pm', '12:00 midnight', '2:00 am'], 2),
            ('What happens if a resident student fails to vacate and surrender room keys at the end of the session?', ['Free holiday stay', 'Loss of bed space for two semesters', 'Automatic graduation', '10% rent discount'], 1),
        ],
    },
    {
        'order': 13,
        'title': 'University Dress Code & Enforcement',
        'description': 'Mandatory decency standards, 11 specific prohibited dress items for male and female students, laboratory coat compliance, and official enforcement.',
        'estimated_minutes': 8,
        'sections': [
            (
                'Core Standard of Decency',
                'The University requires all students to dress decently at all times on campus and in Halls of Residence. Indecent dressing and cross-gender impersonation are forbidden.\n\n'
                'A dress is considered decent IF AND ONLY IF:\n'
                '1. It covers the body from the shoulders to below the knees.\n'
                '2. It is NOT transparent.\n'
                '3. It is NOT tight to the extent of showing the shape of any covered body part conspicuously.'
            ),
            (
                'Specific Dress Code Prohibitions',
                'Prohibited items across academic areas and hostels include:\n'
                '• Clothes or attire commanding unnecessary attention or curiosity.\n'
                '• Dark glasses/goggles in lecture rooms or hostels (only medically recommended glasses allowed).\n'
                '• Exceptionally high-heeled shoes preventing normal walking posture.\n'
                '• Dazzling, glittering, or shining fabrics.\n'
                '• Transparent/"see-through" blouses, tops, or skirts; strapped or tight dresses.\n'
                '• Male apparel failing to cover arms and legs below the knees; unbuttoned coats/shirts showing bare chest.\n'
                '• Clothes with obscene/indecent inscriptions or pictures; tattered jeans or jeans with holes.\n'
                '• Attire that prevents wearing laboratory coats during practicals.'
            ),
            (
                'Enforcement & Penalties for Violators',
                'University officials (lecturers, invigilators, administrative staff, and security) are empowered to enforce the dress code immediately by:\n'
                '1. Refusing to attend to the violating student.\n'
                '2. Sending the student out of lecture rooms, examination halls, laboratories, or workshops.\n'
                '3. Presenting repeat or defiant violators to the Students\' Disciplinary Committee (SDC) for formal punishment.'
            ),
        ],
        'quiz': [
            ('According to the Dress Code, which three conditions define a decent dress?', ['Expensive, ironed, and branded', 'Covers shoulders to below knees, not transparent, and not tight', 'White colour only, long sleeves, and tie', 'Traditional attire only'], 1),
            ('Are students allowed to wear non-medically recommended dark glasses in lecture rooms?', ['Yes, anytime', 'Only on Fridays', 'No, only recommended glasses are allowed', 'Yes, in final year'], 2),
            ('Which type of jeans is explicitly prohibited by the University Dress Code?', ['Blue jeans', 'Black jeans', 'Tattered jeans and jeans with holes', 'Wide-leg jeans'], 2),
            ('Why must attire allow wearing laboratory coats during practicals?', ['For fashion', 'To participate safely and actively in practicals', 'To hide ID cards', 'Only for medical students'], 1),
            ('Which action are University officials empowered to take against a dress code violator?', ['Confiscate their phone', 'Send them out of lecture rooms, exam halls, or laboratories', 'Cancel their admission immediately without hearing', 'Fine them 50,000 Naira on the spot'], 1),
            ('To which body can persistent dress code violators be referred for punishment?', ['The University Library', 'The Students\' Disciplinary Committee (SDC)', 'The Sports Unit', 'The Catering Service'], 1),
        ],
    },
    {
        'order': 14,
        'title': 'Students\' Union Government, Clubs & Press Council',
        'description': 'SUG/Students\' Consultative Council structure, 3.0 CGPA leadership rule, union vehicle/finance rules, club registration, and Press Council ethics.',
        'estimated_minutes': 10,
        'sections': [
            (
                'Students\' Consultative Council (SCC) & SUG Organs',
                'Student governance operates through the Students\' Consultative Council (SCC) / Students\' Union Government (SUG), which is NOT a trade union.\n'
                '• Organs: Congress (all students), Parliament / Students\' Representative Assembly (SRA), and Executive Council (President, VP, Secretary General, PRO, Financial Secretary, etc.).\n'
                '• Eligibility to Contest: Maturity in age, good conduct, signed code of behaviour, and a MINIMUM CGPA GREATER THAN 3.0 (students with CGPA < 3.0 cannot lead any union, club, or association).'
            ),
            (
                'Finances, Vehicles & Student Organizations',
                '• Finances: No gate donations may be solicited; clearance from the Dean of Student Affairs is required before soliciting donations.\n'
                '• Union Vehicles: Students are strictly prohibited from driving Union vehicles. Travelling outside Kano metropolis requires Dean approval at least 2 days ahead.\n'
                '• Club Registration: Clubs/societies must register/renew every session with Student Affairs, have a Senior Patron/Adviser, maintain open membership, and keep proper financial records. External guest events require notifying the Registrar at least 2 weeks ahead. The Vice-Chancellor may suspend or proscribe non-compliant clubs.'
            ),
            (
                'Students\' Press Council & Guild of Editors',
                '• Press Council: Composed of 2 external members, 2 non-admin staff, and the Student Affairs Secretary as Secretary. Monitors publications to promote intellectual growth and responsible grievance channels while excluding hate or private-life attacks.\n'
                '• Publication Rules: Must renew registration each session; Guild of Editors vets drafts; 7 copies must be deposited with the Student Affairs Officer 24 hours before circulation; copies go to VC, Registrar, Dean SA, Publication Secretary, and Librarian.\n'
                '• Sanctions: Libel or offensive publications attract expunging, withdrawal, written apology, rustication of editors, or publication ban.'
            ),
        ],
        'quiz': [
            ('What minimum CGPA is required for a student to lead or contest office in any union, club, or association?', ['1.50', '2.00', '3.0 (more than 3.0)', '4.50'], 2),
            ('Are students permitted to drive Students\' Union vehicles?', ['Yes, with a learner permit', 'Yes, within Kano', 'No, driving of Union vehicles by any student is strictly prohibited', 'Only the SUG President may drive'], 2),
            ('How many days in advance must permission be sought from the Dean of Student Affairs to use a Union vehicle outside Kano?', ['2 days', '7 days', '14 days', '30 days'], 0),
            ('Before soliciting donations within or outside the University, from whom must clearance be obtained?', ['The Hall Porter', 'The Dean, Student Affairs', 'The University Librarian', 'The Sports Coach'], 1),
            ('How many copies of a vetted student publication must be deposited with the Student Affairs Officer 24 hours before circulation?', ['1 copy', '3 copies', '7 copies', '15 copies'], 2),
            ('Who has the prerogative to suspend, dissolve, or proscribe any student society or club?', ['The SUG Treasurer', 'The Vice-Chancellor', 'The Hall Porter', 'The Class Representative'], 1),
        ],
    },
    {
        'order': 15,
        'title': 'Use of University Premises & NYSC Mobilization Guide',
        'description': 'Advance booking rules for campus venues, trading/staff-authority bans, and NYSC eligibility, concessional posting, and exemption categories.',
        'estimated_minutes': 8,
        'sections': [
            (
                'Use of University Premises & Campus Conduct',
                'Permission to use University premises must be obtained from the Dean, Student Affairs under strict advance timelines:\n'
                '• Standard student body events: at least 48 hours in advance.\n'
                '• Events collecting gate fees: at least one (1) week in advance.\n'
                '• Events involving external participants: at least two (2) weeks in advance with a detailed programme (no invitations before approval).\n'
                '• Specific venues (Dining Halls, Common Rooms, Lecture Halls): also require advance approval from Catering/Hall authorities or the Faculty Dean.\n'
                '• Trading & Staff: Trading or admitting/patronizing hawkers in hostels or academic buildings is forbidden. University employees are NOT subject to orders from students.'
            ),
            (
                'NYSC Eligibility & Concessional Posting',
                'Established by Decree of 24th May 1973 (replaced by Decree 51 of 16th June 1993) to promote national unity, NYSC mobilization is coordinated through the Student Affairs Division.\n'
                '• Eligible for NYSC: Fresh graduates, previously omitted graduates, and graduates whose call-up letters were returned to NYSC or remain in University custody.\n'
                '• Concessional Posting Eligibility:\n'
                '  1. Married women (with newspaper advertisement, court sworn affidavit, and husband\'s workplace introductory letter).\n'
                '  2. Sick persons (with a medical certificate from a government general hospital).'
            ),
            (
                'NYSC Exemption Categories',
                'The following categories are EXEMPTED from NYSC service (must submit ID cards and enlistment/award letters):\n'
                '• Nigerian graduates above 30 years of age on graduation.\n'
                '• Serving members of the Army, Police, State Security Services (SSS), Defence Intelligence Service (DIS), Nigerian Security Organization (NSO), and National Intelligence Agency (NIA).\n'
                '• Recipients of National Honours.\n\n'
                'Important Note: Officers of Customs, Immigration, FRSC, etc. are NOT exempted from NYSC.'
            ),
        ],
        'quiz': [
            ('How far in advance must a student body apply to the Dean of Student Affairs to use University premises for a standard event?', ['12 hours', '48 hours', '1 week', '1 month'], 1),
            ('How far in advance must permission be sought for campus events involving external participants?', ['48 hours', '1 week', 'At least 2 weeks', '1 day'], 2),
            ('Are students allowed to trade or admit hawkers into hostels or academic buildings?', ['Yes, after 4pm', 'Yes, with a small fee', 'No, trading and admitting hawkers are forbidden', 'Only on weekends'], 2),
            ('Are University employees subject to orders from students?', ['Yes, from final-year students', 'Yes, from SUG officers', 'No, University employees are not subject to orders from students', 'Only in the cafeteria'], 2),
            ('Above what age on graduation is a Nigerian graduate exempted from NYSC?', ['25 years', '28 years', '30 years', '35 years'], 2),
            ('Which of the following paramilitary officers are NOT exempted from NYSC according to the handbook?', ['Army', 'Police', 'Customs, Immigration, and FRSC officers', 'National Intelligence Agency (NIA)'], 2),
        ],
    },
]


@transaction.atomic
def seed_all():
    print('=' * 68)
    print('  HANDBOOKNUK: SEEDING 15 MODULES & QUIZZES (MAX 10 Qs/MODULE)')
    print('=' * 68)

    # 1. Upsert Badges
    for b_data in BADGES_DATA:
        Badge.objects.update_or_create(
            code=b_data['code'],
            defaults={
                'name': b_data['name'],
                'description': b_data['description'],
                'icon_name': b_data['icon_name'],
                'xp_value': b_data['xp_value'],
            }
        )
    print(f'[OK] Badges synced: {Badge.objects.count()}')

    # 2. Replace existing handbook modules cleanly so order 1..15 is exact
    Module.objects.all().delete()

    total_sections = 0
    total_questions = 0

    for mod_data in MODULES_DATA:
        module = Module.objects.create(
            order=mod_data['order'],
            title=mod_data['title'],
            description=mod_data['description'],
            estimated_minutes=mod_data['estimated_minutes'],
            is_published=True,
        )

        for sec_idx, (sec_title, sec_content) in enumerate(mod_data['sections'], start=1):
            Section.objects.create(
                module=module,
                order=sec_idx,
                title=sec_title,
                content=sec_content,
            )
            total_sections += 1

        quiz = Quiz.objects.create(
            module=module,
            title=f"Module {mod_data['order']} Mastery Quiz",
            pass_percentage=70.00,
            time_limit_seconds=420,
        )

        q_list = mod_data['quiz']
        assert len(q_list) <= 10, f"Module {mod_data['order']} exceeds 10 questions!"

        labels = ['A', 'B', 'C', 'D']
        for q_idx, item in enumerate(q_list, start=1):
            q_text, opts, correct_idx = item[0], item[1], item[2]
            reason = item[3] if len(item) > 3 else QUESTION_EXPLANATIONS.get((mod_data['order'], q_idx), '')
            question = Question.objects.create(
                quiz=quiz,
                order=q_idx,
                text=q_text,
                explanation=reason,
            )
            for o_idx, opt_text in enumerate(opts):
                Option.objects.create(
                    question=question,
                    label=labels[o_idx],
                    text=opt_text,
                    is_correct=(o_idx == correct_idx),
                )
            total_questions += 1

        print(f"  -> Module {module.order:02d}: {module.title} ({len(mod_data['sections'])} sections, {len(q_list)} questions)")

    # 3. Ensure every existing student has Module 1 unlocked
    mod1 = Module.objects.get(order=1)
    for student in StudentProfile.objects.all():
        StudentProgress.objects.get_or_create(
            student=student,
            module=mod1,
            defaults={'is_unlocked': True, 'is_completed': False}
        )

    print('=' * 68)
    print(f'  DONE: {Module.objects.count()} Modules | {total_sections} Sections | {total_questions} Questions')
    print('=' * 68)


def export_answer_key_markdown():
    """Exports all 15 modules, 90 quiz questions, correct answers, and reasons to workspace."""
    workspace_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    out_path = os.path.join(workspace_root, 'HANDBOOK_QUIZ_ANSWER_KEY.md')

    lines = [
        '# HandbookNUK — Complete Quiz Answer Key & Explanations (15 Modules)',
        '',
        '> **Faculty of Computing, Northwest University, Kano**  ',
        '> Total Modules: **15** | Questions per Module: **6** | Total Questions: **90** | Pass Threshold: **70% (5/6)**',
        '',
        '---',
        '',
    ]

    for mod in Module.objects.prefetch_related('quiz__questions__options').order_by('order'):
        lines.append(f"## Module {mod.order:02d}: {mod.title}")
        lines.append('')
        quiz = getattr(mod, 'quiz', None)
        if not quiz:
            continue
        for q in quiz.questions.order_by('order'):
            correct_opt = q.options.filter(is_correct=True).first()
            lines.append(f"**Q{q.order}. {q.text}**")
            for opt in q.options.order_by('label'):
                mark = ' ✅' if opt.is_correct else ''
                lines.append(f"- {opt.label}. {opt.text}{mark}")
            if correct_opt:
                lines.append(f"- **Correct Answer:** `{correct_opt.label}` — {correct_opt.text}")
            if q.explanation:
                lines.append(f"- **Reason:** {q.explanation}")
            lines.append('')
        lines.append('---')
        lines.append('')

    with open(out_path, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines))
    print(f'[OK] Answer key written to: {out_path}')


if __name__ == '__main__':
    seed_all()
    export_answer_key_markdown()
