import { DEFAULT_ROLES, type HRAdminState } from "./hr-defaults";

export const EMPTY_HR_STATE: HRAdminState = {
  language: "EN",
  roles: DEFAULT_ROLES,
  qrCodes: [],
  qrLogs: [],
  workTasks: [],
  geofence: {
    officeName: "Head Office",
    latitude: 11.5564,
    longitude: 104.9282,
    radiusKm: 0.2,
  },
  holidays: [],
  users: [],
  lateRequests: [],
  leaveRequests: [],
  tickets: [],
  notifications: [],
  sessions: [],
  activities: [],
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
    mobileUpdateUrl: "",
    mobileReleaseNotes: "",
    companyName: "HR Management Corp",
    supportEmail: "support@company.com",
  },
};
