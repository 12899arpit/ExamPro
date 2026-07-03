# ExamPro — Online Exam System

A browser-based online exam platform where users can sign up, take a timed multiple-choice exam, review their score, track their attempt history, and manage their profile. Includes a separate PIN-protected admin panel for managing questions, users, and results.

This is a **frontend-only** project (HTML, CSS, vanilla JavaScript). There is no server or database — all data is stored in the browser using `localStorage` and `sessionStorage`.

## Features

**User side**
- Sign up / login (`signUp_page.html`, `login_page.html`)
- Dashboard with quick stats and navigation (`Dashboard.html`)
- Timed exam with question navigation grid, shuffled questions/options, and auto-submit on timeout (`exam_page.html`)
- Result screen with score summary after each attempt (`result.html`)
- Attempt history with sortable table and stats chart (`history.html`)
- Profile page: edit details, change password (with strength meter), view personal stats (`profile.html`)

**Admin side**
- PIN-gated access (default PIN: `1234`, changeable via `localStorage`)
- Question bank management (add / edit / delete questions)
- View all registered users
- View all exam results across users
- Export users and results to CSV

## Tech stack

- HTML5
- CSS3 (custom styling per page, no framework)
- Vanilla JavaScript (no libraries or frameworks)
- Browser Storage API (`localStorage` / `sessionStorage`) as the data layer

## How data is stored

There is no backend or database. All app data lives in the browser's storage under keys such as:

| Key | Purpose |
|---|---|
| `exampro_users` | Registered user accounts |
| `exampro_session` | Currently logged-in session |
| `exampro_questions` | Question bank (editable via admin panel) |
| `exampro_admin_pin` | Admin panel PIN |
| `exampro_results_<email>` | Per-user exam attempt history |
| `exampro_last_attempt` | Most recent attempt (used to render the result page) |

**Important limitation:** because `localStorage` and `sessionStorage` are scoped per browser (and per device), accounts and data created in one browser (e.g. Safari) will **not** be available in another browser (e.g. Chrome) or on another device. There is no real user authentication or cross-device sync — this would require a real backend and database to fix.

## Getting started

No build step or server required.

1. Download or clone the project.
2. Open `login_page.html` (or `signUp_page.html` to create an account) directly in a browser.
3. To access the admin panel, open `admin.html` and enter the PIN (`1234` by default).

## Project structure

```
Online exam system/
├── login_page.html / signUp_page.html   # Auth pages
├── Dashboard.html                       # User dashboard
├── exam_page.html                       # Exam-taking flow
├── result.html                          # Post-exam score screen
├── history.html                         # Attempt history
├── profile.html                         # User profile & settings
├── admin.html                           # Admin panel (PIN-gated)
├── style.css, DashBoard_page.css, ...   # Per-page styling
└── admin.js, exam.js, history.js, ...   # Per-page logic
```

## Known limitations

- No real backend, API, or database — data does not persist across browsers/devices and is lost if browser storage is cleared.
- No real authentication or password security (passwords are stored client-side, not hashed).
- Admin PIN is stored client-side and easily bypassed by anyone with dev tools access.
- Intended as a frontend/UI portfolio project, not production-ready software.

## Possible next steps

- Replace `localStorage` with a real backend (e.g. FastAPI or Node/Express) and a database (PostgreSQL/SQLite) for real accounts, persistence, and multi-device access.
- Add proper password hashing and session-based/token-based authentication.
- Move the question bank and results to server-side storage with proper access control.