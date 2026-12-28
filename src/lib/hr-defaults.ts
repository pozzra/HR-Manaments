export type DayStatus = "Present" | "Late" | "Absent" | "Leave" | "Holiday";
export type TicketStatus = "Open" | "In Progress" | "Resolved";
export type TicketPriority = "Low" | "Medium" | "High" | "Urgent";
export type AppLanguage = "EN" | "KH";
export type ThemeMode = "light" | "dark" | "system";

export type RolePermissionKey =
  | "overview"
  | "users"
  | "attendance"
  | "leave"
  | "helpdesk"
  | "notifications"
  | "security"
  | "settings"
  | "qrAttendance"
  | "roles"
  | "work"
  | "apiGateway"
  | "mobileControl";

export type WorkTaskStatus = "Pending" | "Processing" | "Completed";

export interface WorkTask {
  id: string;
  title: string;
  description: string;
  assignedToId: string;
  assignedToName: string;
  assignedBy: string;
  priority: TicketPriority;
  dueDate: string;
  status: WorkTaskStatus;
  progress: number;
  progressNote?: string;
  updatedAt: string;
}

export interface SystemRole {
  id: string;
  name: string;
  description: string;
  permissions: RolePermissionKey[];
  defaultDayOffWeekdays?: number[];
  isSystemDefault?: boolean;
}

export interface QRScanRecord {
  id: string;
  qrId: string;
  qrToken: string;
  userId: string;
  userName: string;
  action: "Check-In" | "Check-Out";
  deviceDate: string;
  deviceTime: string;
  deviceInfo: string;
  deviceLat?: number;
  deviceLng?: number;
  distanceKm?: number;
  attendanceStatus: DayStatus;
  note: string;
}

export interface AttendanceQRCode {
  id: string;
  label: string;
  officeName: string;
  latitude: number;
  longitude: number;
  radiusKm: number;
  token: string;
  createdAt: string;
  expiresAt: string;
  workStartTime: string;
  workEndTime: string;
  qrType?: "Auto" | "Check-In" | "Check-Out";
  active: boolean;
  scannedBy: QRScanRecord[];
}

export const DEFAULT_ROLES: SystemRole[] = [
  {
    id: "ROLE-ADMIN",
    name: "HR Controller Admin",
    description: "Full control over all users, roles, notifications, QR attendance, and system settings.",
    permissions: [
      "overview",
      "users",
      "attendance",
      "leave",
      "helpdesk",
      "notifications",
      "security",
      "settings",
      "qrAttendance",
      "roles",
      "work",
      "apiGateway",
      "mobileControl",
    ],
    defaultDayOffWeekdays: [0],
    isSystemDefault: true,
  },
  {
    id: "ROLE-HR",
    name: "HR Staff",
    description: "Manage attendance, leave requests, QR attendance codes, and send notifications.",
    permissions: ["overview", "attendance", "leave", "notifications", "qrAttendance", "work"],
    defaultDayOffWeekdays: [0],
    isSystemDefault: true,
  },
  {
    id: "ROLE-USER",
    name: "Normal User",
    description: "View work dashboard, notifications, attendance status, and scan QR to check in.",
    permissions: ["overview", "attendance", "notifications", "qrAttendance", "work"],
    defaultDayOffWeekdays: [0],
    isSystemDefault: true,
  },
];

export interface EmployeeUser {
  id: string;
  name: string;
  email: string;
  password?: string;
  avatarUrl?: string;
  phone?: string;
  gender?: "Male" | "Female" | "Other";
  dateOfBirth?: string;
  joinDate?: string;
  address?: string;
  role: string;
  roleId?: string;
  department: string;
  status: "Active" | "Inactive";
  initials: string;
  lastMobileLogin: string;
  appVersion?: string;
  sessionsRevokedAt?: number;
  todayAttendance: DayStatus;
  calendarDays?: Record<string, "Working" | "DayOff">;
  leaveQuotas: {
    annualTotal: number;
    annualUsed: number;
    specialTotal: number;
    specialUsed: number;
    unpaidTotal: number;
    unpaidUsed: number;
    sickDays: number;
  };
}

export interface LateRequest {
  id: string;
  userId: string;
  employeeName: string;
  date: string;
  expectedTime: string;
  reason: string;
  status: "Pending" | "Approved" | "Rejected";
  adminNote?: string;
}

export interface HolidayItem {
  id: string;
  date: string;
  name: string;
  type: "Public Holiday" | "Company Holiday";
}

export interface LeaveRequest {
  id: string;
  userId: string;
  employeeName: string;
  type: "Annual" | "Special" | "Sick" | "Unpaid";
  dateRange: string;
  days: number;
  reason: string;
  status: "Pending" | "Approved" | "Rejected";
  adminComment?: string;
}

export interface TicketReply {
  id: string;
  author: string;
  role: "Admin" | "Employee";
  message: string;
  imageUrl?: string;
  voiceUrl?: string;
  time: string;
}

export interface HelpDeskTicket {
  id: string;
  title: string;
  supportType: string;
  issueType: string;
  priority: TicketPriority;
  status: TicketStatus;
  requesterId: string;
  requesterName: string;
  assignedTo: string;
  createdAt: string;
  replies: TicketReply[];
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  target: string;
  type: "Announcement" | "Alert" | "IT Update";
  time: string;
  unread: boolean;
  linkTo?: string;
}

export interface ActiveSessionItem {
  id: string;
  userId: string;
  employeeName: string;
  deviceId?: string;
  deviceModel: string;
  os: string;
  appVersion?: string;
  ipAddress: string;
  location?: string;
  loginTime: string;
}

export interface BannedDeviceItem {
  id: string;
  deviceId?: string;
  deviceModel: string;
  employeeName?: string;
  userId?: string;
  reason?: string;
  bannedAt: string;
}

export interface ActivityLogItem {
  id: string;
  actor: string;
  action: string;
  time: string;
  category: "user" | "attendance" | "leave" | "ticket" | "notification" | "security" | "settings";
}

export interface SystemSettings {
  defaultLanguage: AppLanguage;
  themeMode: ThemeMode;
  pushNotificationsEnabled: boolean;
  requireGeofenceClockIn: boolean;
  maintenanceMode: boolean;
  maintenanceMessage?: string;
  mobileAppVersion?: string;
  mobileMinVersion?: string;
  mobileForceUpdate?: boolean;
  mobileAutoSyncGitHub?: boolean;
  mobileUpdateUrl?: string;
  mobileReleaseNotes?: string;
  companyName: string;
  companyLogo?: string;
  supportEmail: string;
}

export interface HRAdminState {
  language: AppLanguage;
  roles: SystemRole[];
  qrCodes: AttendanceQRCode[];
  qrLogs: QRScanRecord[];
  workTasks: WorkTask[];
  geofence: {
    officeName: string;
    latitude: number;
    longitude: number;
    radiusKm: number;
  };
  holidays: HolidayItem[];
  users: EmployeeUser[];
  lateRequests: LateRequest[];
  leaveRequests: LeaveRequest[];
  tickets: HelpDeskTicket[];
  notifications: NotificationItem[];
  sessions: ActiveSessionItem[];
  revokedSessionIds?: string[];
  bannedDevices?: BannedDeviceItem[];
  activities: ActivityLogItem[];
  settings: SystemSettings;
}

export const DEFAULT_HR_STATE: HRAdminState = {
  language: "EN",
  roles: DEFAULT_ROLES,
  qrCodes: [],
  qrLogs: [],
  workTasks: [],
  geofence: {
    officeName: "Head Office — Phnom Penh",
    latitude: 11.5564,
    longitude: 104.9282,
    radiusKm: 0.2,
  },
  holidays: [
    {
      id: "HOL-1",
      date: "Dec 10, 2026",
      name: "Human Rights Day",
      type: "Public Holiday",
    },
    {
      id: "HOL-2",
      date: "Dec 29, 2026",
      name: "December 29 Holiday",
      type: "Company Holiday",
    },
  ],
  users: [
    {
      id: "USR-01",
      name: "PISETH SOEURN",
      email: "piseth.soeurn@company.com",
      role: "IT Support Officer",
      department: "IT Support",
      status: "Active",
      initials: "PS",
      lastMobileLogin: "Today, 09:41 AM",
      todayAttendance: "Late",
      leaveQuotas: {
        annualTotal: 18,
        annualUsed: 18,
        specialTotal: 7,
        specialUsed: 0,
        unpaidTotal: 6,
        unpaidUsed: 0,
        sickDays: 0,
      },
    },
    {
      id: "USR-02",
      name: "Jane Doe",
      email: "jane.doe@company.com",
      role: "HR Manager",
      department: "HR",
      status: "Active",
      initials: "JD",
      lastMobileLogin: "Today, 08:30 AM",
      todayAttendance: "Present",
      leaveQuotas: {
        annualTotal: 18,
        annualUsed: 4,
        specialTotal: 7,
        specialUsed: 1,
        unpaidTotal: 6,
        unpaidUsed: 0,
        sickDays: 1,
      },
    },
    {
      id: "USR-03",
      name: "Sokha Chan",
      email: "sokha.chan@company.com",
      role: "Finance Analyst",
      department: "Finance",
      status: "Active",
      initials: "SC",
      lastMobileLogin: "Today, 08:45 AM",
      todayAttendance: "Present",
      leaveQuotas: {
        annualTotal: 18,
        annualUsed: 2,
        specialTotal: 7,
        specialUsed: 0,
        unpaidTotal: 6,
        unpaidUsed: 0,
        sickDays: 0,
      },
    },
    {
      id: "USR-04",
      name: "Dara Kim",
      email: "dara.kim@company.com",
      role: "Operations Lead",
      department: "Operations",
      status: "Active",
      initials: "DK",
      lastMobileLogin: "Yesterday, 05:10 PM",
      todayAttendance: "Absent",
      leaveQuotas: {
        annualTotal: 18,
        annualUsed: 6,
        specialTotal: 7,
        specialUsed: 2,
        unpaidTotal: 6,
        unpaidUsed: 0,
        sickDays: 2,
      },
    },
    {
      id: "USR-05",
      name: "Vanna Lim",
      email: "vanna.lim@company.com",
      role: "Android Developer",
      department: "IT Support",
      status: "Active",
      initials: "VL",
      lastMobileLogin: "Today, 08:52 AM",
      todayAttendance: "Present",
      leaveQuotas: {
        annualTotal: 18,
        annualUsed: 3,
        specialTotal: 7,
        specialUsed: 0,
        unpaidTotal: 6,
        unpaidUsed: 0,
        sickDays: 0,
      },
    },
    {
      id: "USR-06",
      name: "Bopha Meas",
      email: "bopha.meas@company.com",
      role: "Accountant",
      department: "Finance",
      status: "Inactive",
      initials: "BM",
      lastMobileLogin: "Dec 18, 2026",
      todayAttendance: "Leave",
      leaveQuotas: {
        annualTotal: 18,
        annualUsed: 10,
        specialTotal: 7,
        specialUsed: 1,
        unpaidTotal: 6,
        unpaidUsed: 1,
        sickDays: 3,
      },
    },
  ],
  lateRequests: [
    {
      id: "LR-104",
      userId: "USR-01",
      employeeName: "PISETH SOEURN",
      date: "Dec 26, 2026",
      expectedTime: "09:15 AM",
      reason: "Heavy rain & traffic on Monivong Blvd",
      status: "Pending",
    },
    {
      id: "LR-101",
      userId: "USR-04",
      employeeName: "Dara Kim",
      date: "Dec 24, 2026",
      expectedTime: "08:50 AM",
      reason: "Motorbike maintenance",
      status: "Approved",
      adminNote: "Approved by HR",
    },
  ],
  leaveRequests: [
    {
      id: "LV-2026-08",
      userId: "USR-03",
      employeeName: "Sokha Chan",
      type: "Annual",
      dateRange: "Dec 28 - Dec 30, 2026",
      days: 3,
      reason: "Year-end family trip",
      status: "Pending",
    },
    {
      id: "LV-2026-07",
      userId: "USR-05",
      employeeName: "Vanna Lim",
      type: "Special",
      dateRange: "Dec 31, 2026",
      days: 1,
      reason: "Family ceremony",
      status: "Pending",
    },
    {
      id: "LV-2026-06",
      userId: "USR-02",
      employeeName: "Jane Doe",
      type: "Annual",
      dateRange: "Dec 22 - Dec 23, 2026",
      days: 2,
      reason: "Personal errands",
      status: "Approved",
      adminComment: "Covered by HR team",
    },
  ],
  tickets: [
    {
      id: "IT-00019",
      title: "Erorr microsoft",
      supportType: "IT Support",
      issueType: "Computer / hardware",
      priority: "Medium",
      status: "Open",
      requesterId: "USR-01",
      requesterName: "PISETH SOEURN",
      assignedTo: "Vanna Lim",
      createdAt: "Today, 10:15 AM",
      replies: [
        {
          id: "R-1",
          author: "PISETH SOEURN",
          role: "Employee",
          message: "Microsoft Office activation error 0x80070005 on laptop.",
          time: "10:15 AM",
        },
      ],
    },
    {
      id: "IT-00022",
      title: "test",
      supportType: "IT Support",
      issueType: "Network / VPN",
      priority: "Medium",
      status: "Open",
      requesterId: "USR-03",
      requesterName: "Sokha Chan",
      assignedTo: "PISETH SOEURN",
      createdAt: "Today, 11:40 AM",
      replies: [],
    },
    {
      id: "IT-00011",
      title: "testtest",
      supportType: "IT Support",
      issueType: "Software / License",
      priority: "Medium",
      status: "In Progress",
      requesterId: "USR-02",
      requesterName: "Jane Doe",
      assignedTo: "PISETH SOEURN",
      createdAt: "Yesterday",
      replies: [
        {
          id: "R-2",
          author: "Jane Doe",
          role: "Employee",
          message: "Calendar sync issue on Android v1.0.",
          time: "Yesterday, 2:10 PM",
        },
      ],
    },
    {
      id: "IT-00010",
      title: "ttt",
      supportType: "IT Support",
      issueType: "Computer / hardware",
      priority: "Medium",
      status: "Open",
      requesterId: "USR-04",
      requesterName: "Dara Kim",
      assignedTo: "Unassigned",
      createdAt: "Dec 24, 2026",
      replies: [],
    },
    {
      id: "IT-00009",
      title: "New hire laptop provisioning",
      supportType: "IT Support",
      issueType: "Computer / hardware",
      priority: "Medium",
      status: "Open",
      requesterId: "USR-02",
      requesterName: "Jane Doe",
      assignedTo: "PISETH SOEURN",
      createdAt: "Dec 23, 2026",
      replies: [],
    },
    {
      id: "IT-00008",
      title: "Wi-Fi certificate renewal",
      supportType: "IT Support",
      issueType: "Network / VPN",
      priority: "High",
      status: "Open",
      requesterId: "USR-05",
      requesterName: "Vanna Lim",
      assignedTo: "Unassigned",
      createdAt: "Dec 22, 2026",
      replies: [],
    },
    {
      id: "IT-00007",
      title: "USB-C dock not detecting monitor",
      supportType: "IT Support",
      issueType: "Computer / hardware",
      priority: "Low",
      status: "Open",
      requesterId: "USR-06",
      requesterName: "Bopha Meas",
      assignedTo: "PISETH SOEURN",
      createdAt: "Dec 21, 2026",
      replies: [],
    },
    {
      id: "IT-00006",
      title: "Two-factor auth reset request",
      supportType: "IT Support",
      issueType: "Account / Access",
      priority: "Urgent",
      status: "Open",
      requesterId: "USR-03",
      requesterName: "Sokha Chan",
      assignedTo: "Unassigned",
      createdAt: "Dec 20, 2026",
      replies: [],
    },
    {
      id: "IT-00005",
      title: "Adobe Creative Cloud license",
      supportType: "IT Support",
      issueType: "Software / License",
      priority: "Low",
      status: "Open",
      requesterId: "USR-02",
      requesterName: "Jane Doe",
      assignedTo: "Unassigned",
      createdAt: "Dec 19, 2026",
      replies: [],
    },
    {
      id: "IT-00004",
      title: "Conference room HDMI adapter",
      supportType: "IT Support",
      issueType: "Computer / hardware",
      priority: "Medium",
      status: "Open",
      requesterId: "USR-04",
      requesterName: "Dara Kim",
      assignedTo: "Unassigned",
      createdAt: "Dec 18, 2026",
      replies: [],
    },
    {
      id: "IT-00003",
      title: "ERP password unlock",
      supportType: "IT Support",
      issueType: "Account / Access",
      priority: "High",
      status: "Open",
      requesterId: "USR-03",
      requesterName: "Sokha Chan",
      assignedTo: "PISETH SOEURN",
      createdAt: "Dec 17, 2026",
      replies: [],
    },
    {
      id: "IT-00002",
      title: "Scanner driver update on Windows 11",
      supportType: "IT Support",
      issueType: "Software / License",
      priority: "Low",
      status: "Open",
      requesterId: "USR-06",
      requesterName: "Bopha Meas",
      assignedTo: "Unassigned",
      createdAt: "Dec 16, 2026",
      replies: [],
    },
    {
      id: "IT-00001",
      title: "Headset mic static noise",
      supportType: "IT Support",
      issueType: "Computer / hardware",
      priority: "Low",
      status: "Open",
      requesterId: "USR-01",
      requesterName: "PISETH SOEURN",
      assignedTo: "Unassigned",
      createdAt: "Dec 15, 2026",
      replies: [],
    },
    {
      id: "IT-00023",
      title: "SharePoint folder permission",
      supportType: "IT Support",
      issueType: "Account / Access",
      priority: "Medium",
      status: "Open",
      requesterId: "USR-05",
      requesterName: "Vanna Lim",
      assignedTo: "Unassigned",
      createdAt: "Today, 12:05 PM",
      replies: [],
    },
  ],
  notifications: [
    {
      id: "N-1",
      title: "New help desk request IT-00022",
      message: "Sokha Chan submitted ticket IT-00022 (test)",
      target: "IT Support",
      type: "IT Update",
      time: "2m ago",
      unread: true,
      linkTo: "/help-desk?q=IT-00022",
    },
    {
      id: "N-2",
      title: "Jane Doe replied on IT-00011",
      message: "Calendar sync issue on Android v1.0.",
      target: "All Mobile Users",
      type: "IT Update",
      time: "15m ago",
      unread: true,
      linkTo: "/help-desk?q=IT-00011",
    },
    {
      id: "N-3",
      title: "សេចក្តីជូនដំណឹងថ្ងៃឈប់សម្រាក ២៩ ធ្នូ",
      message: "ក្រុមហ៊ុននឹងឈប់សម្រាកនៅថ្ងៃទី ២៩ ធ្នូ ២០២៦ (December 29 Holiday)",
      target: "All Mobile Users",
      type: "Announcement",
      time: "1h ago",
      unread: true,
      linkTo: "/attendance",
    },
    {
      id: "N-4",
      title: "Geofence Alert: PISETH SOEURN",
      message: "Clock-in attempt 6.0 km from Head Office (0.2 km radius)",
      target: "IT Support",
      type: "Alert",
      time: "2h ago",
      unread: true,
      linkTo: "/attendance",
    },
    {
      id: "N-5",
      title: "សំណើឈប់សម្រាកថ្មី LV-2026-08",
      message: "Sokha Chan requested 3 days Annual Leave",
      target: "HR",
      type: "Announcement",
      time: "3h ago",
      unread: true,
      linkTo: "/leave",
    },
  ],
  sessions: [
    {
      id: "SES-01",
      userId: "USR-01",
      employeeName: "PISETH SOEURN",
      deviceModel: "Samsung Galaxy S24",
      os: "Android 15 (Kotlin v1.0)",
      ipAddress: "103.208.220.14",
      loginTime: "Today, 09:41 AM",
    },
    {
      id: "SES-02",
      userId: "USR-01",
      employeeName: "PISETH SOEURN",
      deviceModel: "Pixel 8 Pro",
      os: "Android 15 (Kotlin v1.0)",
      ipAddress: "103.208.220.19",
      loginTime: "Yesterday, 06:12 PM",
    },
    {
      id: "SES-03",
      userId: "USR-02",
      employeeName: "Jane Doe",
      deviceModel: "Xiaomi 14",
      os: "Android 14 (Kotlin v1.0)",
      ipAddress: "110.74.219.88",
      loginTime: "Today, 08:30 AM",
    },
    {
      id: "SES-04",
      userId: "USR-03",
      employeeName: "Sokha Chan",
      deviceModel: "OPPO Find X7",
      os: "Android 14 (Kotlin v1.0)",
      ipAddress: "110.74.219.95",
      loginTime: "Today, 08:45 AM",
    },
  ],
  activities: [
    {
      id: "ACT-1",
      actor: "HR Admin",
      action: "Initialized HR Admin Controller v1.0 workspace",
      time: "08:00 AM",
      category: "settings",
    },
    {
      id: "ACT-2",
      actor: "Sokha Chan",
      action: "Submitted ticket IT-00022 (Medium priority)",
      time: "11:40 AM",
      category: "ticket",
    },
    {
      id: "ACT-3",
      actor: "PISETH SOEURN",
      action: "Submitted Late Request LR-104 (Dec 26, 2026)",
      time: "09:15 AM",
      category: "attendance",
    },
  ],
  settings: {
    defaultLanguage: "EN",
    themeMode: "system",
    pushNotificationsEnabled: true,
    requireGeofenceClockIn: true,
    maintenanceMode: false,
    maintenanceMessage:
      "System is currently under scheduled maintenance. Please try again shortly.",
    mobileAppVersion: "1.0.0",
    mobileMinVersion: "1.0.0",
    mobileForceUpdate: false,
    mobileAutoSyncGitHub: true,
    mobileUpdateUrl: "",
    mobileReleaseNotes: "",
    companyName: "HR Management Corp",
    supportEmail: "it-support@company.com",
  },
};
