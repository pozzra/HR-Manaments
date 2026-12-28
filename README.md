# HR Management System — Web Admin & Android Mobile App

A full-stack **HR Admin Controller** web platform (**Next.js 16 App Router**, **React 19**, **TypeScript**, **Tailwind CSS v4**) paired with a production **Kotlin + Jetpack Compose** Android mobile app (`Mobile App Endpoint`), REST API Gateway, **Supabase / Neon Postgres** persistence, and automated **GitHub Actions** APK release pipeline.

---

## Key Features

### 1. Web Admin Controller (`src/`)
- **Role-Based Access Control (RBAC)**
  - Built-in roles (**HR Controller Admin**, **HR Staff**, **Normal User**) plus custom role creation with granular permissions (`overview`, `users`, `attendance`, `qrAttendance`, `work`, `leave`, `helpdesk`, `notifications`, `roles`, `security`, `settings`, `apiGateway`, `mobileControl`) and per-role default day-off weekdays.
  - Automatic role detection on sign-in using username, email, or email prefix + password.
  - Strict data isolation: Normal Users only see their own attendance, work progress, QR logs, and targeted notifications.
- **High-DPI QR Attendance Posters & Anti-Fake GPS**
  - Generate Check-In, Check-Out, or Auto QR codes rendered as high-DPI (`560×720`) wall posters with **Company Logo**, **Company Name**, GPS radius, and shift hours (`08:00–17:00`).
  - Download as PNG or print **only the selected QR poster** directly from the card.
  - Live device date/time/OS capture, GPS geofence verification, and **Fake GPS / Mock Location** blocking.
- **Attendance, Holidays & Work/Day-Off Calendar**
  - Attendance matrix showing employee avatar, department, Time In, Time Out, GPS location, and status.
  - Per-user **Work & Day Off Calendar** (Working in Green, Day Off in Red) synced with role day-off rules and company/public holidays.
  - Late Requests approval queue, Geofence settings, and Holiday Calendar CRUD.
- **Help Desk Queue (Text, Image & Voice)**
  - Ticket management (`Open`, `In Progress`, `Resolved`) with priority, technician assignment, and real-time conversation drawer supporting text, image attachments, and voice recordings.
- **Work Progress & Leave Management**
  - Assign work tasks to employees with `0%–100%` progress tracking and notes.
  - Leave requests approval queue with automatic balance deduction (Annual, Special, Unpaid, Sick).
- **Mobile App Control Center (in System Settings)**
  - **Mobile App Maintenance Mode:** Toggle maintenance ON/OFF with a custom notice message that pauses mobile app access.
  - **Mobile App Version & Force Update:** Manage Latest Version, Min Required Version, APK download URL, Release Notes, and **Force Update Required** (only blocks older app versions).
  - **Auto-Detect on GitHub Push:** Automatically syncs the latest version, changelog, and `.apk` download link from `pozzra/HR-Manaments` Releases.
- **Security, Active Sessions & Device Ban**
  - Live table of active mobile sessions (Employee, Device Model, OS, App Version badge, IP Address, Location, Login Time).
  - **Revoke Session**, **Revoke All**, **Ban Device** (`ផ្អាកឧបករណ៍`), and **Unban Device** controls.
- **Bilingual (EN | ខ្មែរ) & Theme Modes**
  - Instant **English / Khmer (`ខ្មែរ`)** switching across all modules with `Noto Sans Khmer` support.
  - **Light**, **Dark**, and **System** theme modes.

### 2. Android Mobile App (`Mobile App Endpoint/`)
- **Tech Stack:** Kotlin, Jetpack Compose, Material 3, Retrofit 2, OkHttp 4, Jetpack DataStore, CameraX + ML Kit Barcode Scanning, Google Play Services Location.
- **Screens & Flows:**
  - Animated **Splash Screen** & centered **Login Screen** synced live with Company Name & Logo.
  - **5-Tab Floating Bottom Navigation Bar:** `Home` · `Attend` · **Scan QR (Center)** · `Leave` · `Support`.
  - **Banking-Style QR Scanner:** Gold rounded viewfinder, centered Flashlight (`ពន្លឺ`) toggle, camera-only scanning (no file upload), and GPS + anti-mock-location verification.
  - **Attendance Calendar & Late Requests:** Monthly calendar showing Working (`W`) and Day Off / Holiday (`OFF`) dates in red, plus late arrival request submission.
  - **Help Desk Chat:** Messenger-style thread with image attachments (tap to view/save), voice recording/playback, edit/delete own messages, and `BackHandler` navigation.
  - **Profile & Settings (from Home Header):** Theme switcher (`Light` / `Dark` / `System`), `EN | ខ្មែរ` language toggle, **Where You Signed In** (with confirmation dialogs for Revoke / Revoke All + auto-logout), conditional **Update Available** option, and **Sign Out** confirmation dialog.
  - **Maintenance & Device Ban Screens:** Displays a Maintenance screen or non-dismissible **Device Banned** popup when controlled from Web Admin.

### 3. Multi-Backend Database Support (`src/lib/db.ts`)
Supports automatic fallback across:
1. **Supabase REST API** (`SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`)
2. **Supabase / Standard Postgres** (`SUPABASE_DATABASE_URL` or `DATABASE_URL` via `pg`)
3. **Neon Serverless Postgres** (`DATABASE_URL` / `POSTGRES_URL`)
4. **Local JSON / Vercel `/tmp` Fallback** (`data/hr-database.json` locally)

---

## Project Structure

```text
HR-Manaments/
├── .github/
│   └── workflows/
│       └── release-android-apk.yml       # Auto-build shrunk Release APK & publish GitHub Release
├── Mobile App Endpoint/                  # Kotlin + Jetpack Compose Android App
│   ├── app/
│   │   ├── build.gradle.kts              # Version config, release shrinking & signing
│   │   ├── proguard-rules.pro            # R8/ProGuard rules for Retrofit, Gson & ML Kit
│   │   └── src/main/java/com/hrmanagement/app/
│   │       ├── data/                     # ApiClient, HrApiService, ApiModels, TokenStore, HrRepository
│   │       ├── ui/                       # Screens (Login, Home, Attendance/QR, Leave, HelpDesk, More, Splash) & Theme
│   │       ├── util/                     # NotificationHelper
│   │       ├── viewmodel/                # HrViewModel (state, 30s polling, branding & update sync)
│   │       ├── HrApplication.kt
│   │       └── MainActivity.kt
│   └── scripts/
│       └── sync-branding.py              # Syncs Company Name & Logo from API into APK icon & strings.xml
├── data/
│   └── hr-database.json                  # Local JSON database (auto-created at runtime)
├── public/                               # Static public assets
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── hr/route.ts               # Web Admin DB API (GET, PUT, DELETE)
│   │   │   ├── session-info/route.ts     # Client IP & UA metadata
│   │   │   └── mobile/                   # 13 Mobile REST API endpoints
│   │   │       ├── auth/login/route.ts
│   │   │       ├── auth/logout/route.ts
│   │   │       ├── company/route.ts
│   │   │       ├── home/route.ts
│   │   │       ├── attendance/route.ts
│   │   │       ├── attendance/qr-scan/route.ts
│   │   │       ├── attendance/late-request/route.ts
│   │   │       ├── leave/route.ts
│   │   │       ├── tickets/route.ts
│   │   │       ├── tickets/[id]/reply/route.ts
│   │   │       ├── work/route.ts
│   │   │       ├── notifications/route.ts
│   │   │       ├── sessions/route.ts
│   │   │       └── version-sync/route.ts # GitHub Release auto-detection & sync
│   │   ├── announcements/page.tsx
│   │   ├── attendance/page.tsx
│   │   ├── employees/page.tsx
│   │   ├── help-desk/page.tsx
│   │   ├── leave/page.tsx
│   │   ├── qr-attendance/page.tsx
│   │   ├── roles/page.tsx
│   │   ├── security/page.tsx
│   │   ├── settings/page.tsx
│   │   ├── work-progress/page.tsx
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/admin/
│   │   ├── AdminLoginScreen.tsx
│   │   ├── AdminOverview.tsx
│   │   ├── AdminRolesAndQR.tsx
│   │   ├── AdminSecondarySections.tsx
│   │   ├── AdminSections.tsx
│   │   ├── AdminShell.tsx
│   │   ├── AdminWorkTasks.tsx
│   │   ├── ApiGatewayPanel.tsx
│   │   └── ConfirmModal.tsx
│   └── lib/
│       ├── db.ts                         # Supabase REST, Postgres (pg), Neon & local JSON adapter
│       ├── github-mobile-sync.ts         # GitHub Releases & Gradle version auto-sync
│       ├── hr-defaults.ts                # TypeScript schemas & default RBAC roles
│       ├── hr-empty.ts                   # Clean initial database state
│       ├── hr-store.tsx                  # React Context + useReducer state & API sync
│       ├── i18n.ts                       # English & Khmer (ខ្មែរ) translations
│       └── mobile-api.ts                 # HMAC token auth, ban check & notification filtering
├── next.config.ts
├── package.json
└── tsconfig.json
```

---

## Getting Started

### 1. Web Admin Setup
```bash
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

- **Default Admin Sign-In:** `admin` or `admin@company.com` / `admin123`

### 2. Supabase Cloud Database (Optional for Local, Recommended for Vercel)
Add these environment variables to `.env.local` and your **Vercel Project Settings**:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_ANON_KEY`

Create the state table once in **Supabase SQL Editor**:
```sql
create table if not exists public.hr_app_state (
  id text primary key check (id = 'primary'),
  data jsonb not null,
  updated_at timestamptz not null default now()
);
```

### 3. Android APK Builds (GitHub Actions)
Pushing changes under `Mobile App Endpoint/**` to `main` automatically runs `.github/workflows/release-android-apk.yml`:
1. Syncs `companyName` and `companyLogo` into `strings.xml` and launcher mipmap icons.
2. Builds a shrunk Release APK (`gradle assembleRelease`).
3. Publishes a **GitHub Release** (`v<versionName>`) with `HR-Management-v<versionName>.apk` attached.
