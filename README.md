# HR Admin Controller v1.0

A modern, full-stack **HR Admin Controller** web application built with **Next.js 16 (App Router)**, **React**, **TypeScript**, and **Tailwind CSS**, designed for HR Administrators and employees to manage attendance, location-locked QR check-in/out, work progress, leave requests, IT help desk tickets, role-based access control (RBAC), and system settings.

---

## Key Features

- **Role-Based Access Control (RBAC)**
  - Built-in roles (**HR Controller Admin**, **HR Staff**, **Normal User**) plus custom role creation with granular permissions and default day-off weekday rules.
  - Automatic role detection on sign-in using username or email + password.
  - Strict data isolation: Normal Users only see their own attendance, work progress, QR logs, and targeted notifications/announcements.
- **Location-Locked QR Attendance & Anti-Fake GPS**
  - Admins generate branded QR posters with **Company Logo**, **Company Name**, office GPS coordinates, allowed radius (`km`), and shift rules (`08:00` In / `17:00` Out) — downloadable as PNG or printable for the office wall.
  - Single QR handles both **Check-In** and **Check-Out** with automatic **Late** detection (`> 08:00`), live device date/time/OS capture, GPS distance verification, and **Fake GPS / Mock Location** blocking.
- **Attendance, Geofence & Work/Day-Off Calendar**
  - Attendance matrix showing employee profile photo, department, Time In, Time Out, GPS location, and status.
  - Interactive per-user **Work & Day Off Calendar** (Working in Green, Day Off in Red) synced with role day-off rules, Late Requests approval queue, Geofence settings, and Holiday Calendar.
- **Work Progress & Task Assignment**
  - HR/Admin can assign work tasks to employees; Normal Users view their assigned tasks and update processing progress (`0%–100%`), status (`Pending`, `Processing`, `Completed`), and notes.
- **Users Management, Leave, Help Desk & Broadcasts**
  - Full CRUD for employee profiles (with avatar photo upload, phone, DOB, join date, address, and leave quotas).
  - Leave approval queue with automatic balance deduction, IT Help Desk ticket queue with conversation drawer, and targeted EN / ខ្មែរ notifications.
- **Bilingual (EN | ខ្មែរ) & Theme Modes**
  - Instant **English / Khmer (`ខ្មែរ`)** switching with `Noto Sans Khmer` support.
  - **Light**, **Dark**, and **System** theme modes in System Settings.
- **Persistent Server Database**
  - Local development stores state in `data/hr-database.json` via `/api/hr` (`GET`, `PUT`, `DELETE`).
  - Vercel stores state in the Supabase `hr_app_state` table because function filesystems are temporary and isolated per instance.
  - Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in Vercel. Apply `supabase/migrations/20261227000000_create_hr_app_state.sql` in the connected Supabase project's SQL Editor before deploying this storage change. The first request seeds an empty table from `data/hr-database.json`.

---

## Project Structure

```text
HR-Manaments/
├── data/
│   └── hr-database.json                 # Persistent JSON database (auto-created at runtime)
├── public/                              # Static public assets
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── hr/
│   │   │       └── route.ts             # REST API endpoints (GET, PUT, DELETE)
│   │   ├── announcements/
│   │   │   └── page.tsx                 # Notifications & Broadcasts page
│   │   ├── attendance/
│   │   │   └── page.tsx                 # Attendance Matrix, Calendar, Late & Geofence page
│   │   ├── employees/
│   │   │   └── page.tsx                 # Users Management (Profile CRUD) page
│   │   ├── help-desk/
│   │   │   └── page.tsx                 # IT Support Help Desk Queue page
│   │   ├── leave/
│   │   │   └── page.tsx                 # Leave Requests & Quotas page
│   │   ├── qr-attendance/
│   │   │   └── page.tsx                 # Branded QR Generator, Scanner & Logs page
│   │   ├── roles/
│   │   │   └── page.tsx                 # Roles & Permissions (RBAC) page
│   │   ├── security/
│   │   │   └── page.tsx                 # Active Sessions & Security page
│   │   ├── settings/
│   │   │   └── page.tsx                 # System Settings (Logo, Theme, Language) page
│   │   ├── work-progress/
│   │   │   └── page.tsx                 # Work Assignments & Processing Progress page
│   │   ├── globals.css                  # Tailwind CSS v4, dark mode & UI animations
│   │   ├── layout.tsx                   # Root layout, fonts (Inter + Noto Sans Khmer)
│   │   └── page.tsx                     # Admin Overview Dashboard
│   ├── components/
│   │   └── admin/
│   │       ├── AdminLoginScreen.tsx     # Login screen with auto role detection
│   │       ├── AdminOverview.tsx        # Overview KPIs, charts, CSV export & activity log
│   │       ├── AdminRolesAndQR.tsx      # Roles Manager & Branded QR Attendance UI
│   │       ├── AdminSecondarySections.tsx # Notifications, Security Sessions & Settings
│   │       ├── AdminSections.tsx        # Employees, Attendance, Leave & Help Desk UI
│   │       ├── AdminShell.tsx           # Fixed Navy sidebar, top bar, search & bell menu
│   │       ├── AdminWorkTasks.tsx       # Work Assignment & Progress Tracker UI
│   │       └── ConfirmModal.tsx         # Reusable confirmation dialog
│   └── lib/
│       ├── db.ts                        # Atomic file-system database helper
│       ├── hr-defaults.ts               # TypeScript schemas & default RBAC roles
│       ├── hr-empty.ts                  # Clean initial database state
│       ├── hr-store.tsx                 # React Context + useReducer state & API sync
│       └── i18n.ts                      # English & Khmer (ខ្មែរ) translations
├── next.config.ts                       # Next.js & allowedDevOrigins configuration
├── package.json
└── tsconfig.json
```

---

## Tech Stack

- **Framework:** Next.js 16.5 (App Router, Turbopack)
- **Language:** TypeScript & React 19
- **Styling:** Tailwind CSS v4 (`#0C2D6B` Navy, `#1E50A2` Accent Blue, `#F5F7FB` Surface)
- **Icons & QR:** `lucide-react`, `qrcode`
- **Fonts:** `Inter`, `Noto Sans Khmer`, `JetBrains Mono`

---

## Getting Started

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Run the development server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

3. **Default Admin Sign-In**
   - **Username / Email:** `admin` or `admin@company.com`
   - **Password:** `admin123`

4. **Build for production**
   ```bash
   npm run build
   npm start
   ```
