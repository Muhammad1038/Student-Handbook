# HandbookNUK — Gamified Student Handbook Learning Platform with QR-Verified Certification

> **Final Year Project — Department of Software Engineering, Faculty of Computing, Northwest University, Kano**

![Python](https://img.shields.io/badge/Python-3.14-3776AB?logo=python&logoColor=white)
![Django](https://img.shields.io/badge/Django-6.1%20%7C%20DRF-092E20?logo=django&logoColor=white)
![React Native](https://img.shields.io/badge/React%20Native-Expo%20SDK%2058-61DAFB?logo=expo&logoColor=black)
![SQLite](https://img.shields.io/badge/SQLite-WAL%20Mode-003B57?logo=sqlite&logoColor=white)

**HandbookNUK** is a decoupled, mobile-first learning platform that transforms the Northwest University, Kano Student Handbook into an interactive, mastery-gated course. It combines Bloom's 70% Mastery Learning, gamification (XP, streaks, milestone badges), a centralized Faculty of Computing Resource Vault, and tamper-evident QR-verified PDF certification endorsed by the Student Affairs Division.

---

## Core Features

- **Dual-Identifier Onboarding & Institutional Gate (`accounts`)**
  - Fresh students register immediately using their 14-character JAMB Registration Number (e.g., `202652587398JA`) as a Temporary ID.
  - Active/returning students register with their official Matriculation Number (e.g., `UG22SEN1031`).
  - Temporary ID students can complete orientation Modules 1–2; **Module 3+ and certification remain locked** until they link their official Matriculation Number (`POST /api/v1/auth/upgrade-matric/`, awarding `+50 XP`).
- **Modular E-Handbook & Bloom's 70% Mastery Engine (`handbook`)**
  - Sequential modules with segmented reading clauses.
  - End-of-module quizzes with server-side answer suppression (zero answer-key leakage).
  - Scoring $\ge 70\%$ unlocks the next module; scoring $< 70\%$ requires re-reading and retaking.
- **Gamification Engine (`gamification`)**
  - Immutable XP ledger (`PointTransaction`) for quiz passes (`+25 XP`), first-attempt bonuses (`+25 XP`), matriculation upgrades (`+50 XP`), and resource vault study (`+15 XP`).
  - Milestone badges (`FIRST_STEP`, `EXAM_ACE`, `STREAK_3`, `HANDBOOK_SCHOLAR`) and streak tracking.
- **Faculty of Computing Resource Vault (`resources`)**
  - Houses **50** past examination papers and **4** accredited curricula across **Software Engineering (`SEN`)**, **Computer Science (`CSC`)**, **Cybersecurity (`CYB`)**, and **ICT (`ICT`)**.
  - Filter by department, academic level (`100L`–`400L`), and keyword search with atomic download tracking.
- **QR-Verified PDF Certification (`certification`)**
  - Enforces 100% handbook completion and official `MATRIC` status before certificate request.
  - Student Affairs Admin clearance workflow (API + Django Admin bulk approve/reject actions).
  - Generates landscape ReportLab PDF certificates endorsed by the **Dean, Student Affairs Division** with a 128-bit **UUID4** QR code.
  - Zero-auth public verification page (`/verify/<uuid>/`) and JSON API (`/api/v1/certification/verify/<uuid>/`).
- **Academic Quest Mobile UI (`client/`)**
  - Cross-platform React Native (Expo SDK 58) client with live **Light & Dark** themes, minimalist onboarding, and 2.5D tactile buttons.

---

## Project Structure

```text
Final Year Project/
├── backend/                    # Django REST Framework API & Admin
│   ├── accounts/               # Dual-ID auth, JWT, matric upgrade
│   ├── handbook/               # Modules, sections, 70% mastery quizzes
│   ├── gamification/           # XP ledger, badges, leaderboard
│   ├── resources/              # Past questions, courses, curricula vault
│   ├── certification/          # Certificate requests, ReportLab PDF, QR verify
│   ├── templates/certification/# Public HTML QR verification page
│   ├── core/                   # Project settings (SQLite WAL) & URL routing
│   └── manage.py
├── client/                     # React Native (Expo SDK 58) mobile app
│   ├── src/api/                # Axios client (JWT auto-refresh) & AuthContext
│   ├── src/theme/              # Academic Quest Light/Dark theme tokens
│   ├── src/components/         # TactileButton, ModuleCard
│   ├── src/navigation/         # AuthStack & MainTabNavigator
│   └── src/screens/            # Landing, Auth, Roadmap, Reader, Quiz, Vault, Cert, Profile
├── requirements.txt            # Python dependencies
├── ENGINEERING_JOURNAL.md      # Sprint logs & Architectural Decision Records
└── README.md
```

---

## Prerequisites

- **Python** 3.12+ (tested on Python 3.14.8)
- **Node.js** & **npm**
- **Expo Go** (SDK 58) on Android or iOS for physical device testing

---

## Getting Started

### 1. Backend Setup (`backend/`)

```powershell
python -m venv venv
.\venv\Scripts\pip install -r requirements.txt

cd backend
..\venv\Scripts\python.exe manage.py migrate
..\venv\Scripts\python.exe manage.py runserver 0.0.0.0:8000
```

- **REST API Root:** `http://127.0.0.1:8000/api/v1/`
- **Django Admin:** `http://127.0.0.1:8000/admin/`
- **Public Verification Page:** `http://127.0.0.1:8000/verify/`

*(Optional)* Copy `backend/.env.example` to `backend/.env` to configure `DJANGO_SECRET_KEY`, `DJANGO_DEBUG`, `DJANGO_ALLOWED_HOSTS`, and `PUBLIC_VERIFY_BASE_URL`.

### 2. Mobile Client Setup (`client/`)

```powershell
cd client
npm.cmd install
copy .env.example .env
```

Edit `client/.env` and set `EXPO_PUBLIC_API_URL` to your computer's local Wi-Fi IPv4 address (run `ipconfig` on Windows):

```env
EXPO_PUBLIC_API_URL=http://192.168.1.146:8000/api/v1
```

Start the Expo Metro server:

```powershell
$env:EXPO_NO_TELEMETRY = "1"
npx.cmd expo start -c
```

Scan the QR code with **Expo Go** (on the same Wi-Fi network), or press **`w`** to open in a browser.

---

## Key API Endpoints

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register/` | Public | Register with `TEMP_ID` or `MATRIC` |
| `POST` | `/api/v1/auth/login/` | Public | Obtain JWT `access` & `refresh` tokens |
| `POST` | `/api/v1/auth/token/refresh/` | Public | Rotate refresh token and issue new access token |
| `POST` | `/api/v1/auth/upgrade-matric/` | JWT | Upgrade `TEMP_ID` to `MATRIC` (`+50 XP`, unlocks Module 3) |
| `GET` | `/api/v1/handbook/modules/` | JWT | List modules with lock & completion states |
| `POST` | `/api/v1/handbook/modules/<id>/quiz/submit/` | JWT | Evaluate 70% mastery rule & award XP/badges |
| `GET` | `/api/v1/resources/past-questions/` | JWT | Filter past papers by `dept`, `level`, and `q` |
| `GET` | `/api/v1/resources/past-questions/<id>/download/` | JWT | Download file (or `?mode=meta` JSON) & award `+15 XP` |
| `POST` | `/api/v1/certification/request/` | JWT | Request certificate (requires 100% + `MATRIC`) |
| `GET` | `/api/v1/certification/verify/<uuid>/` | Public | Zero-auth JSON verification endpoint |
| `GET` | `/verify/<uuid>/` | Public | Zero-auth HTML QR verification page |

---

## Automated Test Suites

Run from `backend/`:

```powershell
..\venv\Scripts\python.exe manage.py check
..\venv\Scripts\python.exe test_end_to_end_journey.py
..\venv\Scripts\python.exe test_matric_gating.py
..\venv\Scripts\python.exe test_sprint3.py
```
