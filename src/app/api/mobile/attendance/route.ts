import { authenticateMobileRequest, jsonError, jsonOk } from "@/lib/mobile-api";

export async function GET(request: Request) {
  try {
    const auth = await authenticateMobileRequest(request);
    if (!auth.ok) return auth.response;

    const { db, user } = auth.ctx;
    const role =
      db.roles.find((r) => r.id === user.roleId) ||
      db.roles.find((r) => r.id === "ROLE-USER") ||
      null;

    return jsonOk({
      todayAttendance: user.todayAttendance,
      calendarDays: user.calendarDays || {},
      defaultDayOffWeekdays: role?.defaultDayOffWeekdays || [0],
      holidays: db.holidays,
      geofence: {
        ...db.geofence,
        requireGeofenceClockIn: db.settings.requireGeofenceClockIn,
      },
      qrLogs: db.qrLogs.filter((l) => l.userId === user.id),
      lateRequests: db.lateRequests.filter((r) => r.userId === user.id),
    });
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Failed to load attendance data",
      500
    );
  }
}
