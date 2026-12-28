import { writeDatabase } from "@/lib/db";
import { autoSyncMobileVersionIfEnabled } from "@/lib/github-mobile-sync";
import {
  authenticateMobileRequest,
  filterUserNotifications,
  findBannedDevice,
  jsonError,
  jsonOk,
  sanitizeUser,
} from "@/lib/mobile-api";

export async function GET(request: Request) {
  try {
    const auth = await authenticateMobileRequest(request);
    if (!auth.ok) return auth.response;

    const { db, user, sessionId } = auth.ctx;
    const activeSession = db.sessions.find((s) => s.id === sessionId);
    const reqAppVersion = request.headers.get("x-app-version")?.trim();
    if (
      reqAppVersion &&
      (user.appVersion !== reqAppVersion ||
        (activeSession && activeSession.appVersion !== reqAppVersion))
    ) {
      user.appVersion = reqAppVersion;
      if (activeSession) {
        activeSession.appVersion = reqAppVersion;
      }
      await writeDatabase(db);
    }

    await autoSyncMobileVersionIfEnabled(db);
    const userNotifications = filterUserNotifications(db.notifications, user);
    const unreadNotifications = userNotifications.filter((n) => n.unread).length;

    const myTickets = db.tickets.filter((t) => t.requesterId === user.id);
    const openTicketsCount = myTickets.filter(
      (t) => t.status !== "Resolved"
    ).length;

    const myLeaves = db.leaveRequests.filter((l) => l.userId === user.id);
    const pendingLeaveCount = myLeaves.filter(
      (l) => l.status === "Pending"
    ).length;

    const myTasks = db.workTasks.filter((w) => w.assignedToId === user.id);
    const activeWorkTasksCount = myTasks.filter(
      (w) => w.status !== "Completed"
    ).length;

    const myRecentQrLogs = db.qrLogs
      .filter((log) => log.userId === user.id)
      .slice(0, 10);

    const role =
      db.roles.find((r) => r.id === user.roleId) ||
      db.roles.find((r) => r.id === "ROLE-USER") ||
      null;

    const deviceId = request.headers.get("x-device-id")?.trim();
    const deviceModel = request.headers.get("x-device-model")?.trim();
    const banned = findBannedDevice(db, deviceId, deviceModel);

    return jsonOk({
      user: sanitizeUser(user),
      role,
      deviceBanned: Boolean(banned),
      banReason: banned?.reason || "",
      company: {
        name: db.settings.companyName,
        logo: db.settings.companyLogo || null,
        supportEmail: db.settings.supportEmail,
        maintenanceMode: Boolean(db.settings.maintenanceMode),
        maintenanceMessage:
          db.settings.maintenanceMessage ||
          "System is currently under scheduled maintenance. Please try again shortly.",
      },
      mobileApp: {
        latestVersion: db.settings.mobileAppVersion || "1.0.0",
        minVersion: db.settings.mobileMinVersion || "1.0.0",
        forceUpdate: Boolean(db.settings.mobileForceUpdate),
        updateUrl: db.settings.mobileUpdateUrl || "",
        releaseNotes: db.settings.mobileReleaseNotes || "",
      },
      geofence: {
        ...db.geofence,
        requireGeofenceClockIn: db.settings.requireGeofenceClockIn,
      },
      summary: {
        todayAttendance: user.todayAttendance,
        unreadNotifications,
        openTicketsCount,
        pendingLeaveCount,
        activeWorkTasksCount,
      },
      recentQrLogs: myRecentQrLogs,
    });
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Failed to load home data",
      500
    );
  }
}
