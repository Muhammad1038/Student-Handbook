# HandbookNUK — Gamified Student Handbook Learning Platform with QR-Verified Certification

**Department of Software Engineering, Faculty of Computing, Northwest University, Kano**

HandbookNUK is a decoupled three-tier mobile learning platform that converts the Northwest University Student Handbook into an interactive, mastery-gated course with gamification (XP, streaks, badges), a Faculty of Computing Resource Vault (past questions and curricula), and QR-verified PDF certification endorsed by the Student Affairs Division.

---

## Architecture

- **Backend (`backend/`):** Django + Django REST Framework + SimpleJWT + SQLite (WAL mode) + ReportLab + `qrcode`
  - Apps: `accounts`, `handbook`, `gamification`, `resources`, `certification`
  - Public zero-auth QR verification page: `/verify/<uuid>/` and JSON API `/api/v1/certification/verify/<uuid>/`
- **Mobile Client (`client/`):** React Native (Expo SDK 58) + React Navigation + Axios (with JWT auto-refresh) + Light/Dark Academic Quest theme

---

## Prerequisites

- Python 3.12+ (developed on Python 3.14.8)
- Node.js & npm
- Expo Go app (SDK 58) on Android or iOS for physical device testing

---

## Quick Start

### 1. Backend Setup (`backend/`)

```powershell
python -m venv venv
.\venv\Scripts\pip install -r requirements.txt

cd backend
..\venv\Scripts\python.exe manage.py migrate
..\venv\Scripts\python.exe manage.py runserver 0.0.0.0:8000
```

- **API Base:** `http://127.0.0.1:8000/api/v1/`
- **Django Admin:** `http://127.0.0.1:8000/admin/`
- **Public Verification Page:** `http://127.0.0.1:8000/verify/`

*(Optional)* Copy `backend/.env.example` to `backend/.env` to set `DJANGO_SECRET_KEY`, `DJANGO_DEBUG`, and `PUBLIC_VERIFY_BASE_URL`.

### 2. Mobile Client Setup (`client/`)

```powershell
cd client
npm.cmd install
copy .env.example .env
```

Edit `client/.env` and set `EXPO_PUBLIC_API_URL` to your computer's Wi-Fi IPv4 address (e.g., `http://192.168.1.146:8000/api/v1`).

Start Metro:

```powershell
$env:EXPO_NO_TELEMETRY = "1"
npx.cmd expo start -c
```

Scan the QR code with **Expo Go** on your phone (on the same Wi-Fi network) or press `w` to open in the browser.

---

## Automated Verification Tests

Run from `backend/`:

```powershell
..\venv\Scripts\python.exe test_end_to_end_journey.py
..\venv\Scripts\python.exe test_matric_gating.py
..\venv\Scripts\python.exe test_sprint3.py
```
