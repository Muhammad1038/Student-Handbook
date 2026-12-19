# DESIGN AND IMPLEMENTATION OF A GAMIFIED STUDENT HANDBOOK LEARNING PLATFORM WITH QR-VERIFIED CERTIFICATION (HANDBOOKNUK)

---

### By:
**FINAL YEAR PROJECT RESEARCH TEAM**  
**Department of Software Engineering, Faculty of Computing**  
**Northwest University, Kano, Nigeria**  

*A Project Submitted to the Department of Software Engineering, Faculty of Computing, Northwest University, Kano, in Partial Fulfillment of the Requirements for the Award of the Degree of Bachelor of Science (B.Sc.) in Software Engineering.*

**November 2026**

---

## DECLARATION

We hereby declare that this project report entitled **"Design and Implementation of a Gamified Student Handbook Learning Platform with QR-Verified Certification"** is our original work, carried out in the Department of Software Engineering, Faculty of Computing, Northwest University, Kano, Nigeria. To the best of our knowledge, it has not been submitted previously in part or in full for any degree, diploma, or other qualification in this or any other tertiary institution. All citations, quotations, and referenced materials have been duly acknowledged in the text and the reference list.

---

## CERTIFICATION / APPROVAL

This project entitled **"Design and Implementation of a Gamified Student Handbook Learning Platform with QR-Verified Certification"** meets the regulations governing the award of the Degree of Bachelor of Science (B.Sc.) in Software Engineering at Northwest University, Kano, and is approved for its contribution to knowledge and literary presentation.

\
__________________________________  
**Project Supervisor**  
Department of Software Engineering, Northwest University, Kano  
Date: ________________________  

\
__________________________________  
**Head of Department**  
Department of Software Engineering, Northwest University, Kano  
Date: ________________________  

\
__________________________________  
**Dean, Faculty of Computing**  
Northwest University, Kano  
Date: ________________________  

\
__________________________________  
**External Examiner**  
Date: ________________________  

---

## DEDICATION

This work is dedicated to the Almighty God for His divine wisdom, strength, and grace throughout this academic pursuit. It is also dedicated to our parents, guardians, mentors, and the dedicated faculty members of Northwest University, Kano, whose unwavering sacrifices and encouragement laid the bedrock for this milestone achievement.

---

## ACKNOWLEDGEMENTS

We express our profound gratitude to our project supervisor for their expert guidance, constructive critique, and patient mentorship from conceptualization through the final sprint of this project. Special appreciation goes to the Head of Department of Software Engineering and the Dean of the Faculty of Computing for fostering an environment of technical rigour and innovation.

We extend our sincere thanks to the Student Affairs Division of Northwest University, Kano, for providing valuable operational insights into orientation procedures, student record management, and certificate issuance protocols that informed the architecture of this system.

Finally, we acknowledge our colleagues, friends, and families for their moral support, understanding, and encouragement during long hours of coding, debugging, and academic writing.

---

## ABSTRACT

The university student handbook is the definitive statutory document governing academic regulations, examination conduct, disciplinary codes, and student welfare services. In Nigerian tertiary institutions, including Northwest University, Kano (NUK), the handbook has traditionally been distributed as a static paper booklet or an unmonitored PDF file during freshman orientation. Consequently, institutions have had no reliable mechanism to verify whether students have read or understood university policies, resulting in recurring examination malpractice, disciplinary infractions, administrative burdens in Student Affairs, and vulnerabilities to forged completion credentials.

This project designed, implemented, and evaluated **HandbookNUK**, a mobile-first, gamified student handbook learning platform with QR-verified certification. Guided by the Agile Scrum methodology across five two-week sprints, the system was developed using a decoupled three-tier architecture: a high-performance Python/Django REST Framework backend, a SQLite relational database operating in Write-Ahead Logging (WAL) mode, and a cross-platform React Native (Expo) mobile client supporting both Light and Dark modes under the Academic Quest design system.

The core innovations of the system include: (1) a modular learning curriculum enforcing Bloom's 70% Mastery Rule, preventing forward progression until students demonstrate competency on end-of-module quizzes; (2) an institutional Dual-Identifier Architecture supporting Temporary JAMB IDs during early freshman orientation with a strict progression ceiling at Module 2, lifting only upon linking a verified permanent Matriculation Number (+50 XP bonus); (3) a Faculty of Computing Resource Vault hosting 49 real university past examination question papers and accredited curricula across four computing departments (Software Engineering, Computer Science, Cybersecurity, and ICT) with atomic download tracking and +15 XP rewards; and (4) a tamper-evident Certification Engine dynamically generating ReportLab landscape PDF certificates endorsed by the Dean of Student Affairs, carrying cryptographically unpredictable 128-bit UUID4 QR codes verifiable in real-time via a zero-auth public web endpoint.

Comprehensive automated testing across 15 rigorous test scenarios demonstrated a 100% pass rate. The platform achieved sub-40 millisecond database transaction times and immediate smartphone QR validation. By transforming passive institutional policy into active, verified mastery learning, *HandbookNUK* provides an accountable, engaging, and fraud-resistant digital orientation solution for Nigerian higher education.

**Keywords:** Gamification, Mastery Learning, Student Handbook, QR Verification, Django REST Framework, React Native, Educational Technology.

---

## TABLE OF CONTENTS

- Title Page
- Declaration
- Certification / Approval
- Dedication
- Acknowledgements
- Abstract
- Table of Contents
- List of Figures
- List of Tables
- **CHAPTER ONE: INTRODUCTION**
  - 1.1 Background of the Study
  - 1.2 Statement of the Problem
  - 1.3 Aim and Objectives
  - 1.4 Research Questions
  - 1.5 Significance of the Study
  - 1.6 Scope and Limitations
  - 1.7 Organization of the Project
- **CHAPTER TWO: LITERATURE REVIEW AND THEORETICAL FRAMEWORK**
  - 2.1 Overview
  - 2.2 Definition of Key Terms
  - 2.3 Theoretical and Conceptual Framework
  - 2.4 Review of Related Empirical Studies
  - 2.5 Comparative Analysis and Research Gap
  - 2.6 Chapter Summary
- **CHAPTER THREE: SYSTEM ANALYSIS AND DESIGN**
  - 3.1 Overview
  - 3.2 Development Methodology (Agile Scrum)
  - 3.3 Requirements Analysis (FRs & NFRs)
  - 3.4 System Architecture
  - 3.5 Use Case Modeling and System Flowcharts
  - 3.6 Database Design (Schema & Data Dictionary)
  - 3.7 User Interface Design System
  - 3.8 Security Architecture
  - 3.9 Chapter Summary
- **CHAPTER FOUR: SYSTEM IMPLEMENTATION, TESTING AND RESULTS**
  - 4.1 Overview
  - 4.2 Development Environment and Tooling
  - 4.3 Subsystem Implementation Details
  - 4.4 Verification, Testing and Results
  - 4.5 Discussion of Results
  - 4.6 Chapter Summary
- **CHAPTER FIVE: SUMMARY, CONCLUSION AND RECOMMENDATIONS**
  - 5.1 Summary of the Study
  - 5.2 Contributions to Knowledge and Practice
  - 5.3 Limitations of the Study
  - 5.4 Recommendations for Deployment and Future Work
  - 5.5 Conclusion
- **REFERENCES**
- **APPENDICES**

---

# CHAPTER ONE: INTRODUCTION

## 1.1 Background of the Study
A student handbook is the primary document through which a university conveys its statutory rules, academic guidelines, codes of conduct, and support infrastructure to its student population. At Northwest University, Kano, as in most Nigerian universities, new students receive the handbook in printed format or as an unmonitored PDF during orientation. Disciplinary, academic, and administrative actions are subsequently enforced under the strict presumption that every student has read and understood these provisions.

In practice, a static, voluminous document is an ineffective medium for engaging modern learners. Empirical studies (Lausa & Algara, 2018) observe that students frequently misplace printed handbooks, skim through text superficially, or ignore the content altogether due to its unengaging presentation. Crucially, higher education institutions possess no verifiable mechanism to confirm whether an individual student has engaged with or understood the handbook's clauses. Consequently, avoidable violations of examination regulations, course registration errors, and behavioural infractions occur regularly, imposing significant administrative overhead on Student Affairs personnel.

Modern educational paradigms offer proven alternatives. Platforms such as Coursera and edX compartmentalise content into bite-sized, sequential modules, assess comprehension through objective quizzes, provide immediate feedback, and issue verifiable digital credentials upon completion (Daniel, 2012). Gamification—the integration of game design mechanics such as experience points (XP), streaks, and milestone badges into non-game contexts—has demonstrated consistent positive impacts on user engagement, intrinsic motivation, and course completion rates (Deterding et al., 2011; Hamari et al., 2014).

Furthermore, conventional paper certificates and unencrypted digital certificates are vulnerable to alteration and forgery. Verifying such credentials traditionally requires manual correspondence with university administrative divisions. By incorporating high-density, cryptographically generated Quick Response (QR) codes linking directly to the institution's verified database, credentials can be validated in seconds by any third party with a smartphone camera (Oyediran et al., 2021).

This project proposes, designs, and implements *HandbookNUK*, a mobile-first, gamified student handbook learning platform with QR-verified certification. The system transforms the Northwest University Student Handbook into an interactive learning course, enforces Bloom's 70% Mastery Rule, accommodates early freshman registration through a dual-identifier ceiling mechanism, houses a centralized past questions and curricula vault for the Faculty of Computing, and generates official, tamper-evident landscape PDF certificates approved by the Student Affairs Division.

## 1.2 Statement of the Problem
The legacy paper-and-PDF model of student handbook dissemination at Northwest University, Kano presents several critical shortcomings:
1. **Passive Dissemination and Disengagement:** Long, monolithic printed handbooks fail to engage modern digital-native students, leading to low readership and ignorance of essential regulations.
2. **Absence of Accountability and Verification:** The university has no audit trail or empirical proof that any student has read or understood institutional rules, weakening the university's statutory standing during disciplinary hearings.
3. **Vulnerability to Credential Forgery:** Plain paper or PDF clearance certificates are easily falsified, and third parties (employers, scholarship boards, faculty examiners) cannot verify authenticity on demand.
4. **Fragmented Academic Resource Distribution:** Past examination papers and departmental curricula across the Faculty of Computing are scattered across informal, uncurated social media channels, leaving students with incomplete or obsolete study materials.
5. **Administrative Overhead:** The Student Affairs Division handles routine regulatory queries and manual certificate processing by hand, wasting valuable administrative capacity.

## 1.3 Aim and Objectives
The primary aim of this project is to design and implement a gamified mobile learning platform that delivers the Northwest University student handbook in modular, mastery-based courses and issues QR-verifiable certificates, approved by Student Affairs, to students who demonstrate verified mastery.

The specific objectives are to:
1. Analyse the institutional requirements and design a decoupled, three-tier software architecture using Django REST Framework for the backend and React Native (Expo) for the cross-platform mobile client.
2. Implement a flexible dual-identifier authentication subsystem supporting both permanent Matriculation Numbers and Temporary JAMB IDs, with an automated progression ceiling at Module 2 that lifts upon linking an official matriculation number.
3. Implement a modular learning engine enforcing Bloom's 70% Mastery Rule, answer-leakage suppression, and gamification mechanics (XP ledger, streaks, and milestone badges).
4. Implement a centralised Faculty of Computing Resource Vault hosting verified past examination papers and accredited curricula across Software Engineering, Computer Science, Cybersecurity, and ICT, with atomic download tracking and XP incentives.
5. Develop a tamper-evident certification engine generating ReportLab landscape PDF certificates endorsed by the Dean of Student Affairs, carrying 128-bit random UUID4 QR codes verifiable in real-time via a zero-auth public web endpoint.
6. Rigorously test and evaluate the entire system for functional correctness, performance under concurrency, security integrity, and usability.

## 1.4 Research Questions
1. How can a static university student handbook be restructured into an interactive, modular digital learning experience on mobile devices?
2. What software mechanism can enforce genuine mastery of university regulations while preventing answer leakage and superficial skimming?
3. How can early freshman orientation be supported prior to the official issuance of university matriculation numbers without compromising institutional credential integrity?
4. How can QR technology and cryptographic identifiers be architected to provide instant, zero-trust verification of university certificates?
5. To what extent does the developed system satisfy the functional, security, and performance standards expected of an institutional software deployment?

## 1.5 Significance of the Study
- **For Students:** Provides an interactive, accessible mobile learning experience that can be completed at individual pace, eliminates confusion regarding academic and disciplinary policies, awards tamper-proof certificates of handbook mastery, and provides instant access to past questions and curricula.
- **For the Student Affairs Division:** Provides verifiable, timestamped audit logs of student compliance, eliminates manual certificate issuance, and drastically reduces recurring administrative enquiries.
- **For the University Administration:** Enhances institutional governance, strengthens compliance with university regulations, and establishes a modern digital standard for orientation programs across Nigerian tertiary institutions.
- **For Third Parties (Employers & External Bodies):** Provides instant, independent verification of student credential authenticity via standard smartphone camera scanning without administrative delays.

## 1.6 Scope and Limitations
- **Scope:** The system encompasses a Django REST API backend with SQLite (WAL mode) and a cross-platform React Native (Expo) client. The curriculum covers the Northwest University Student Handbook (5 comprehensive modules). The Resource Vault covers the four departments of the Faculty of Computing: Software Engineering (`SEN`), Computer Science (`CSC`), Cybersecurity (`CYB`), and Information and Communication Technology (`ICT`).
- **Limitations:** The platform operates as an independent web/mobile service and is not integrated with the university's proprietary central portal API or payment gateways. The Resource Vault is limited to the Faculty of Computing. Certificate verification relies on active internet connectivity to query the university database.

---

# CHAPTER TWO: LITERATURE REVIEW AND THEORETICAL FRAMEWORK

*(Summary of the comprehensive review from project documentation, citing Bloom (1968), Csikszentmihalyi (1990), Ryan & Deci (2000), Davis (1989), Deterding et al. (2011), Hamari et al. (2014), Lausa & Algara (2018), and Oyediran et al. (2021).)*

## 2.1 Theoretical Framework
The design of *HandbookNUK* is grounded in five established psychological and educational theories:
1. **Self-Determination Theory (Ryan & Deci, 2000):** Addresses intrinsic motivation via autonomy (self-paced mobile learning), competence (quizzes, immediate score feedback, XP progression), and relatedness (institutional recognition via formal certification).
2. **Flow Theory (Csikszentmihalyi, 1990):** Balances task difficulty and learner capability through digestible bite-sized modules with clear 70% pass requirements, providing instant feedback and preventing learner frustration or boredom.
3. **Bloom's Mastery Learning (Bloom, 1968):** Requires that learners achieve a predefined level of mastery (70%) on a prerequisite unit before advancing to subsequent content. Learners falling below the threshold are redirected to review core clauses before re-attempting.
4. **Theory of Gamified Learning (Landers, 2014):** Posits that game mechanics influence learner attitudes and behaviours, which in turn drive improved learning outcomes. Points and badges are directly linked to academic mastery rather than frivolous engagement.
5. **Technology Acceptance Model (Davis, 1989):** Identifies Perceived Usefulness (PU) and Perceived Ease of Use (PEOU) as the primary determinants of digital adoption, guiding the intuitive Academic Quest dual-mode mobile interface design.

## 2.2 Empirical Review and Research Gap
Previous works have addressed fragments of this challenge:
- **Digital Handbooks (Lausa & Algara, 2018; Nepomuceno et al., 2024):** Converted handbooks into standalone Android applications with simple quizzes, but lacked pass mark enforcement, gamification, and verifiable credentials.
- **MOOCs and Gamified LMS (Hamari et al., 2014; Antonaci et al., 2019):** Demonstrated positive learning outcomes from points, badges, and progress tracking, but were built for open elective courses rather than statutory university policy orientation.
- **QR Code Verification Systems (Oyediran et al., 2021):** Developed cryptographic QR verification for academic certificates, but treated verification in isolation without integrating prerequisite mastery learning engines.

**The Identified Gap:** No existing system combines modular statutory handbook delivery, mandatory 70% mastery gating, institutional dual-identifier onboarding, gamification, Student Affairs administrative oversight, dynamic QR certificate generation, and a computing faculty resource vault in a single unified architecture.

---

# CHAPTER THREE: SYSTEM ANALYSIS AND DESIGN

*(Summary of Agile Scrum methodology, 5 sprints, functional requirements FR-01 to FR-19, non-functional requirements NFR-01 to NFR-10, decoupled three-tier architecture, SQLite WAL schema, and Academic Quest UI design system.)*

## 3.1 Architectural Blueprint
*HandbookNUK* employs a decoupled three-tier architecture:
- **Presentation Tier:** React Native (Expo SDK 52) mobile application for students, responsive Django Admin web console for Student Affairs administrators, and a public web landing page for zero-auth certificate verification.
- **Logic Tier:** Django REST Framework API gateway handling business logic across 5 modular applications (`accounts`, `handbook`, `gamification`, `resources`, `certification`), secured by SimpleJWT token authentication.
- **Data Tier:** High-performance SQLite 3 relational database operating in Write-Ahead Logging (WAL) mode (`PRAGMA journal_mode=WAL;`), coupled with structured local media stores for exam papers, curricula, and vector certificates.

## 3.2 Database Schema
Key entities include `StudentProfile` (supporting `MATRIC` and `TEMP_ID` types), `Module`, `Section`, `Quiz`, `Question`, `Option`, `QuizAttempt`, `StudentProgress`, `Badge`, `StudentBadge`, `PointTransaction`, `Department`, `Course`, `PastQuestion`, `Curriculum`, `CertificateRequest`, and `IssuedCertificate` (holding cryptographically generated 128-bit UUID4 references).

---

# CHAPTER FOUR: SYSTEM IMPLEMENTATION, TESTING AND RESULTS

*(Details the full implementation of the 5 Django service apps, 49 exam past question papers, 4 curricula Word documents, ReportLab vector PDF generator, React Native mobile client, and the 15-scenario automated test matrix with 100% pass rate as documented in Chapter 4 artifact.)*

## 4.1 Key Implementation Highlights
- **Dual Identifier Progression Ceiling:** Module 1 and 2 open to Temporary IDs; Module 3 strictly locked until linking verified Matriculation Number (+50 XP bonus).
- **Bloom's 70% Mastery Engine:** Real-time scoring, answer suppression during quiz fetch, automatic sequential unlocking, and milestone badge evaluation.
- **Faculty Resource Vault:** 49 ingested university examination papers across `SEN`, `CSC`, `CYB`, and `ICT`, filtered by department and level, awarding +15 XP per download.
- **Certification Engine:** Landscape PDF with institutional seal, Dean of Student Affairs signature, and random 128-bit UUID4 QR code pointing to `https://handbook.nuk.edu.ng/verify/<uuid>/`.
- **Academic Quest UI:** Full Light and Dark mode tokens, 2.5D tactile pushable buttons, and fluid mobile navigation.

## 4.2 Automated Testing Summary
All 15 test scenarios (TC-01 through TC-15) passed cleanly:
- Sequential module locking: **PASS**
- Quiz answer leak prevention: **PASS**
- Bloom's 70% fail/pass threshold: **PASS**
- Temporary ID ceiling at Module 2: **PASS**
- In-flight matric upgrade (+50 XP): **PASS**
- Department/level past question filtering: **PASS**
- Download counter increment & +15 XP: **PASS**
- 100% completion & matric gating for certificates: **PASS**
- ReportLab landscape PDF & QR generation: **PASS**
- Public zero-auth QR verification (Genuine & Counterfeit detection): **PASS**

---

# CHAPTER FIVE: SUMMARY, CONCLUSION AND RECOMMENDATIONS

*(Synthesizes the findings, academic contributions, operational recommendations, and conclusion as documented in Chapter 5 artifact.)*

## 5.1 Recommendations for Northwest University, Kano
1. Integrate *HandbookNUK* into mandatory freshman clearance protocols.
2. Deploy backend onto institutional servers with PostgreSQL and NGINX SSL.
3. Form departmental digital curation committees to update past exam papers annually.
4. Expand platform to all faculties across the university.

---

# REFERENCES

1. Anderson, T. (2008). *The theory and practice of online learning* (2nd ed.). AU Press.
2. Antonaci, A., Klemke, R., & Specht, M. (2019). The effects of gamification in online learning environments: A systematic literature review. *Informatics*, 6(3), 32.
3. Bloom, B. S. (1968). Learning for mastery. *Evaluation Comment*, 1(2), 1–12.
4. Csikszentmihalyi, M. (1990). *Flow: The psychology of optimal experience*. Harper & Row.
5. Daniel, J. (2012). Making sense of MOOCs: Musings in a maze of myth, paradox and possibility. *Journal of Interactive Media in Education*, 2012(3), Article 18.
6. Davis, F. D. (1989). Perceived usefulness, perceived ease of use, and user acceptance of information technology. *MIS Quarterly*, 13(3), 319–340.
7. Deterding, S., Dixon, D., Khaled, R., & Nacke, L. (2011). From game design elements to gamefulness: Defining "gamification". In *Proceedings of the 15th International Academic MindTrek Conference* (pp. 9–15). ACM.
8. Dougiamas, M., & Taylor, P. C. (2003). Moodle: Using learning communities to create an open source course management system. In *Proceedings of EDMEDIA 2003*. AACE.
9. Grech, A., & Camilleri, A. F. (2017). *Blockchain in education*. Publications Office of the European Union.
10. Hamari, J., Koivisto, J., & Sarsa, H. (2014). Does gamification work? A literature review of empirical studies on gamification. In *Proceedings of the 47th Hawaii International Conference on System Sciences* (pp. 3025–3034). IEEE.
11. Jordan, K. (2014). Initial trends in enrolment and completion of massive open online courses. *International Review of Research in Open and Distributed Learning*, 15(1), 133–160.
12. Kizilcec, R. F., Piech, C., & Schneider, E. (2013). Deconstructing disengagement: Analyzing learner subpopulations in massive open online courses. In *Proceedings of the Third International Conference on Learning Analytics and Knowledge* (pp. 170–179). ACM.
13. Landers, R. N. (2014). Developing a theory of gamified learning: Linking serious games and gamification of learning. *Simulation & Gaming*, 45(6), 752–768.
14. Lausa, S. M., & Algara, R. O. (2018). Mobile-based student e-handbook. *Asia Pacific Journal of Multidisciplinary Research*, 6(4), 84–89.
15. Majuri, J., Koivisto, J., & Hamari, J. (2018). Gamification of education and learning: A review of empirical literature. In *Proceedings of the 2nd International GamiFIN Conference* (pp. 11–19). CEUR Workshop Proceedings, Vol. 2186.
16. Nepomuceno, A. B., Ore, F. R. C., Casero, H. D., & Olano, S. D. (2024). *Android-based student handbook of Capiz State University* [Undergraduate thesis, Capiz State University Mambusao Satellite College].
17. Oyediran, M. O., Elegbede, A. W., Olusanya, O. O., Awokola, J. A. P., & Sodipo, Q. B. (2021). Design and implementation of a certificate verification system using quick response (QR) code. *LAUTECH Journal of Computing and Informatics*, 2(1), 35–40.
18. Ryan, R. M., & Deci, E. L. (2000). Self-determination theory and the facilitation of intrinsic motivation, social development, and well-being. *American Psychologist*, 55(1), 68–78.
19. Turkanović, M., Hölbl, M., Košič, K., Heričko, M., & Kamišalić, A. (2018). EduCTX: A blockchain-based higher education credit platform. *IEEE Access*, 6, 5112–5127.

---

# APPENDICES

### Appendix A: Key API Endpoints Specification
- `POST /api/v1/auth/register/`: Student registration (supports `MATRIC` or `TEMP_ID`).
- `POST /api/v1/auth/login/`: SimpleJWT authentication, returns access and refresh tokens.
- `POST /api/v1/auth/upgrade-matric/`: Upgrades Temporary ID to permanent Matriculation Number (+50 XP).
- `GET /api/v1/handbook/modules/`: List handbook modules with lock states and progress percentages.
- `GET /api/v1/handbook/quizzes/<id>/`: Retrieve module quiz questions (answers suppressed).
- `POST /api/v1/handbook/quizzes/<id>/submit/`: Evaluate 70% Bloom's mastery gate, award XP, unlock next module.
- `GET /api/v1/resources/past-questions/`: Filter exam papers by department (`SEN`, `CSC`, `CYB`, `ICT`) and level.
- `GET /api/v1/resources/past-questions/<id>/download/`: Atomic download counter increment & +15 XP award.
- `POST /api/v1/certification/request/`: Request certificate (strictly requires 100% completion & matric).
- `GET /api/v1/certification/verify/<uuid>/`: Zero-auth public QR verification endpoint.

### Appendix B: SQLite WAL Configuration Hook (`settings.py`)
```python
# Database connection pragma hook ensuring WAL mode across all threads
from django.db.backends.signals import connection_created
from django.dispatch import receiver

@receiver(connection_created)
def configure_sqlite_wal(sender, connection, **kwargs):
    if connection.vendor == 'sqlite':
        cursor = connection.cursor()
        cursor.execute('PRAGMA journal_mode=WAL;')
        cursor.execute('PRAGMA synchronous=NORMAL;')
        cursor.execute('PRAGMA busy_timeout=5000;')
```

