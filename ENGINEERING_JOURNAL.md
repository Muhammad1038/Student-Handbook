# Software Engineering Project Journal (HandbookNUK)
## Gamified Student Handbook Learning Platform with QR-Verified Certification
**Department of Software Engineering, Faculty of Computing**  
**Northwest University, Kano**  
**Student Researcher:** Final Year Project Team  
**Methodology:** Agile Scrum (5 Sprints)

---

## 1. Project Log & Sprint Records

### Sprint 0: Scoping, Requirements Analysis & Architectural Design
* **Period:** Pre-Implementation Phase | **Status:** Completed
* **Key Achievements:**
  - Authored Chapter 1 (Introduction, Background, Problem Statement, Objectives, Research Questions, Scope & Limitations).
  - Authored Chapter 2 (Literature Review, Theoretical Framework: Self-Determination Theory, Flow Theory, Bloom's Mastery Learning, Davis TAM).
  - Drafted Chapter 3 (System Analysis & Design, 3-Tier Decoupled Architecture, Technology Stack, SQLite WAL justification).
  - Completed **Product Requirements Document (PRD)** and **Minimum Viable Product (MVP)** specifications.
  - Specified 10 Formal Use Cases covering Student, Student Affairs Admin, and Public Verifier roles.
  - Established **Academic Quest** design tokens (dual Light/Dark mode, Plus Jakarta Sans, 2.5D tactile buttons).
  - Built interactive multi-screen HTML prototype (`HandbookNUK_UI_Prototype.html`).

### Sprint 1: Core Backend Scaffolding, SQLite WAL & Dual Authentication
* **Period:** Implementation Phase (Sprint 1) | **Status:** Completed & Verified
* **Key Achievements:**
  - Configured virtual environment (`venv`) with Python 3.14.
  - Installed dependencies: Django 6.1, DRF 3.18, SimpleJWT 5.5, django-cors-headers, Pillow, qrcode, reportlab, python-docx.
  - Initialized modular Django backend with 5 service apps: `accounts`, `handbook`, `gamification`, `resources`, `certification`.
  - Configured and activated SQLite in **Write-Ahead Logging (WAL)** mode.
  - Built custom `User` and `StudentProfile` models supporting **Matriculation Numbers** and **Temporary IDs (JAMB Reg)**.
  - Implemented JWT authentication (`/register/`, `/login/`, `/profile/`).
  - Seeded database with Admin, 4 Departments, 4 Badges, 5 Handbook Modules, and 7 Core Courses.

### Sprint 2: Handbook Delivery, Mastery Learning Engine & Temporary ID Ceiling Gate
* **Period:** Implementation Phase (Sprint 2) | **Status:** Completed & Verified
* **Key Achievements:**
  - Implemented `ModuleListView` and locked `ModuleDetailView` with strict access gating.
  - Implemented `QuizDetailView` with zero answer key leakage to students.
  - Implemented `QuizSubmitView` enforcing Bloom's **70% Mastery Rule**:
    - Score $\ge 70\%$: marks module completed, unlocks next sequential module, awards +25 XP, awards +25 first-attempt bonus, evaluates milestone badges (`FIRST_STEP`, `EXAM_ACE`, `HANDBOOK_SCHOLAR`).
    - Score $< 70\%$: locks forward progression, directs student to re-read module clauses before re-attempting.
  - **Implemented Institutional Rule: Temporary ID Progression Ceiling at Module 2**:
    - Fresh students registered with a Temporary ID can complete orientation Module 1 and Module 2.
    - Upon passing Module 2, Module 3 is **strictly locked** with flag `requires_matric_upgrade = True`.
    - Direct attempts to read Module 3 or take its quiz return `403 Forbidden` (`MATRIC_UPGRADE_REQUIRED`).
  - Implemented `POST /api/v1/auth/upgrade-matric/`:
    - Allows student to link their official permanent **Matriculation Number** (e.g. `UG22SEN1031`).
    - Upgrades `id_type` to `MATRIC` and category to `ACTIVE`.
    - Awards **+50 Milestone XP**.
    - Automatically lifts the lock on Module 3.
  - Automated integration test suites (`test_sprint2.py` and `test_matric_gating.py`): **100% PASS**.

### Sprint 3: Faculty Resource Library (Past Questions & Curricula)
* **Period:** Implementation Phase (Sprint 3) | **Status:** Completed & Verified
* **Key Achievements:**
  - Automated ingestion of 49 real university examination documents from workspace `Past Qs/` directory.
  - Catalogued accredited curriculum documents for all 4 departments: Software Engineering (`SEN`), Computer Science (`CSC`), Cybersecurity (`CYB`), Information & Communication Technology (`ICT`).
  - Implemented department and level filtering (`100L`–`400L`) and full-text keyword search across course codes and titles.
  - Implemented secure file download with atomic download counter increment and **+15 Vault XP** gamification incentive.
  - Automated integration test suite (`test_sprint3.py`): **100% PASS**.

### Sprint 4: Certification Engine, Student Affairs Approval & QR Verification
* **Period:** Implementation Phase (Sprint 4) | **Status:** Completed & Verified
* **Key Achievements:**
  - Enforced strict **100% handbook completion gating** on `POST /api/v1/certification/request/` (blocked when $<100\%$).
  - Enforced strict check ensuring certificates are **never** issued under a Temporary ID (`MATRIC_REQUIRED_FOR_CERTIFICATE`).
  - Developed `ReportLab` landscape PDF certificate generator with Northwest University Kano header, double borders, student credentials, official Dean of Student Affairs signatory, and embedded QR code.
  - Developed cryptographic QR code generator using 128-bit random **UUID4** references.
  - Built Student Affairs admin clearance workflow (via API and one-click bulk action in Django Admin).
  - Built public zero-auth verification endpoint `GET /api/v1/certification/verify/<uuid>/` allowing any smartphone camera or third party to verify genuine authenticity in seconds.
  - Added anti-tamper security validation rejecting invalid or counterfeit UUIDs.
  - Automated integration test suite (`test_sprint4.py`): **100% PASS**.

### Sprint 5: React Native Mobile Client & Academic Quest Integration
* **Period:** Implementation Phase (Sprint 5) | **Status:** Completed & Validated
* **Key Achievements:**
  - Initialized React Native client with Expo SDK 52 in `client/`.
  - Installed and resolved all 902 dependencies (`@react-navigation/native`, `@react-navigation/bottom-tabs`, `axios`, `react-native-screens`, `AsyncStorage`).
  - Configured **Academic Quest** theme engine (`src/theme/`) with live **Light Mode** and **Dark Mode** support.
  - Built 2.5D tactile pushable button components (`TactileButton.js`) with mechanical depth offsets.
  - Built complete mobile screen suite:
    - `RegisterScreen.js`: Dual enrollment toggle (Fresh vs. Active).
    - `LoginScreen.js`: Fast identifier + password auth.
    - `RoadmapScreen.js`: Dynamic progress ring, streak chip, module lock states, and matric upgrade banner.
    - `ModuleReaderScreen.js`: Clause-by-clause reading interface.
    - `QuizScreen.js`: 4 option cards with 70% Bloom's mastery evaluation modal.
    - `ResourceVaultScreen.js`: 4 computing departments scroller, search, and exam paper downloads.
    - `CertificateScreen.js`: Official landscape certificate preview with gold seal & QR code.
    - `ProfileScreen.js`: Live Dark/Light mode toggle, badge collection, and matric upgrade modal.
  - Upgraded Expo ecosystem to **SDK 58** (`expo@58.0.25`, `react-native@0.88.1`, `react@19.3.0`, `expo-status-bar@58.0.5`, `@react-native-async-storage/async-storage@2.2.0`, `react-native-screens@4.30.1`, `react-native-safe-area-context@5.11.1`, `@expo/vector-icons@15.0.2`) for full forward-compatibility with the latest Expo Go mobile application.
  - Validated Expo configuration (`npx.cmd expo config --type public`): **Exit Code 0 (PASS - SDK 58.0.0)**.
  - **HCI & Minimalist UI Redesign:**
    - Authored clean minimalist Onboarding & Landing screen (`LandingScreen.js`) presenting the two core institutional pillars (Interactive E-Handbook and Faculty Resource Vault) with clear call-to-actions.
    - Updated `AppNavigator.js` to route new users to `Landing` first, with top navigation back-affordance on `Register` and `Login` screens.
    - De-cluttered dense and boilerplate texts across all client screens (`LoginScreen`, `RegisterScreen`, `RoadmapScreen`, `ResourceVaultScreen`, `CertificateScreen`, `ProfileScreen`) to reduce cognitive load and enhance usability following HCI principles.
  - **Master End-to-End User Journey Integration Test (`backend/test_end_to_end_journey.py`):**
    - Executed 15-step master lifecycle simulation: Temporary ID registration -> Bloom's 70% failure block -> Retake pass -> Module 2 completion -> Module 3 Temp ID ceiling gate (HTTP 403) -> In-flight matric upgrade (+50 XP) -> Modules 3-5 mastery (100%) -> Badges collection -> Resource Vault download (+15 XP) -> Certificate request -> Student Affairs approval -> ReportLab PDF compilation -> Public zero-auth QR verification -> Fake UUID tamper rejection: **Exit Code 0 (100% PASS)**.

---

## 2. Key Architectural Decisions (ADRs)

| ADR ID | Decision Title | Selected Option | Rationale & Trade-offs |
| :--- | :--- | :--- | :--- |
| **ADR-01** | Database Engine | SQLite 3 (WAL Mode) | **Chosen:** Zero-config embedded database, portable for defense demonstrations, microsecond query speeds for curriculum lookups.<br>**Trade-off:** High write concurrency (>500 writes/sec) requires tuning. Decoupled via Django ORM for seamless PostgreSQL migration. |
| **ADR-02** | Frontend Client | React Native (Expo SDK) | **Chosen:** Single codebase for Android & iOS; instant physical device testing via Expo Go QR code scan. |
| **ADR-03** | API Architecture | Django REST Framework (DRF) | **Chosen:** Modular monolith architecture (`accounts`, `handbook`, `gamification`, `resources`, `certification`), built-in Admin panel, SimpleJWT token authentication. |
| **ADR-04** | Assessment Gating | 70% Mastery Threshold | **Chosen:** Enforces Bloom's Mastery Learning. Students scoring $<70\%$ must re-read module before retaking quiz; next module remains locked until passed. |
| **ADR-05** | Student Identification | Dual Identifier Support & Module 2 Ceiling Gate | **Chosen:** Allows freshers to start orientation on **Temporary ID** (JAMB), but halts progression at Module 2 until official **Matriculation Number** is linked, ensuring certificates carry genuine matric numbers. |
| **ADR-06** | Certificate Verification | UUID4 + QR Code | **Chosen:** Non-guessable 128-bit random UUID embedded in QR code pointing to a zero-auth public web verification view. |

---

*All 5 Sprints (Backend, Database, Real Data Seeding, and React Native Mobile Client) are completed and validated: November 2026.*
