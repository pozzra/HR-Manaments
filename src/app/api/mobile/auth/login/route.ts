import { readDatabase, writeDatabase } from "@/lib/db";
import type { ActiveSessionItem } from "@/lib/hr-defaults";
import {
  findBannedDevice,
  getClientMeta,
  jsonError,
  jsonOk,
  sanitizeUser,
  signMobileToken,
} from "@/lib/mobile-api";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string;
      username?: string;
      password?: string;
      deviceId?: string;
      deviceModel?: string;
      os?: string;
      appVersion?: string;
    };

    const identifier = (body.email || body.username || "").trim().toLowerCase();
    const password = (body.password || "").trim();

    if (!identifier || !password) {
      return jsonError("Email/username and password are required", 400);
    }

    const db = await readDatabase();
    if (db.settings.maintenanceMode) {
      return jsonError(
        db.settings.maintenanceMessage ||
          "System is currently in maintenance mode. Please try again later.",
        503
      );
    }

    // Keep the documented built-in admin login consistent with the web app,
    // even when a seeded admin account already exists in the database.
    const isBuiltInAdminLogin =
      (identifier === "admin@company.com" || identifier === "admin") &&
      password === "admin123";

    // Match the same identifiers the admin web login accepts: full email,
    // username/full name, or the email local part (e.g. "kunamra").
    let user = isBuiltInAdminLogin
      ? db.users.find((u) => u.roleId === "ROLE-ADMIN")
      : db.users.find((u) => {
          const email = (u.email || "").trim().toLowerCase();
          const name = (u.name || "").trim().toLowerCase();
          return (
            email === identifier ||
            name === identifier ||
            email.split("@")[0] === identifier
          );
        });

    if (isBuiltInAdminLogin) {
      user =
        db.users.find((u) => u.id === "USR-ADMIN") ||
        db.users.find(
          (u) =>
            u.roleId === "ROLE-ADMIN" &&
            (u.email || "").trim().toLowerCase() === "admin@company.com"
        );
      if (!user) {
        user = {
          id: "USR-ADMIN",
          name: "ADMIN",
          email: "admin@company.com",
          password: "admin123",
          role: "HR Controller Admin",
          roleId: "ROLE-ADMIN",
          department: "HR",
          status: "Active",
          initials: "AD",
          lastMobileLogin: "Just now",
          todayAttendance: "Present",
          leaveQuotas: {
            annualTotal: 18,
            annualUsed: 0,
            specialTotal: 7,
            specialUsed: 0,
            unpaidTotal: 6,
            unpaidUsed: 0,
            sickDays: 0,
          },
        };
        db.users = [user, ...db.users];
      } else {
        user.name = "ADMIN";
        user.initials = "AD";
      }
    }

    if (!user) {
      return jsonError("Invalid credentials", 401);
    }

    const expectedPassword = (user.password || "123456").trim();
    if (!isBuiltInAdminLogin && password !== expectedPassword) {
      return jsonError("Invalid credentials", 401);
    }

    if (user.status !== "Active") {
      return jsonError("Your account is inactive. Contact HR Admin.", 403);
    }

    const meta = getClientMeta(request);
    const now = new Date();
    const loginTime = now.toISOString().replace("T", " ").slice(0, 19);
    const sessionId = `MOB-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const headerDeviceId = request.headers.get("x-device-id")?.trim();
    const resolvedDeviceId = body.deviceId?.trim() || headerDeviceId || undefined;
    const resolvedDeviceModel =
      body.deviceModel?.trim() ||
      request.headers.get("x-device-model")?.trim() ||
      "Android Mobile Device";

    const banned = findBannedDevice(db, resolvedDeviceId, resolvedDeviceModel);
    if (banned) {
      return jsonError(
        banned.reason ||
          "This device has been banned by HR Admin. Contact support.",
        403
      );
    }

    const headerVersion = request.headers.get("x-app-version")?.trim();
    const resolvedAppVersion =
      body.appVersion?.trim() || headerVersion || undefined;

    const newSession: ActiveSessionItem = {
      id: sessionId,
      userId: user.id,
      employeeName: user.name,
      deviceId: resolvedDeviceId,
      deviceModel: resolvedDeviceModel,
      os: body.os?.trim() || meta.userAgent,
      appVersion: resolvedAppVersion,
      ipAddress: meta.ipAddress,
      location: meta.location,
      loginTime,
    };

    user.lastMobileLogin = loginTime;
    if (resolvedAppVersion) {
      user.appVersion = resolvedAppVersion;
    }
    // Preserve sessions on other devices for the same user; replace only if the
    // exact same deviceId logs in again.
    db.sessions = [
      newSession,
      ...db.sessions.filter((s) => {
        if (s.userId !== user.id) return true;
        if (resolvedDeviceId && s.deviceId) {
          return s.deviceId !== resolvedDeviceId;
        }
        return s.deviceModel !== resolvedDeviceModel;
      }),
    ];
    db.activities = [
      {
        id: `ACT-${Date.now()}`,
        actor: user.name,
        action: `Signed in from mobile app (${newSession.deviceModel})`,
        time: loginTime,
        category: "security",
      },
      ...db.activities.slice(0, 49),
    ];

    await writeDatabase(db);

    const token = signMobileToken({
      userId: user.id,
      sessionId,
      iat: Date.now(),
    });

    const role =
      db.roles.find((r) => r.id === user.roleId) ||
      db.roles.find((r) => r.id === "ROLE-USER") ||
      null;

    return jsonOk({
      token,
      sessionId,
      user: sanitizeUser(user),
      role,
      settings: {
        companyName: db.settings.companyName,
        companyLogo: db.settings.companyLogo || null,
        supportEmail: db.settings.supportEmail,
        defaultLanguage: db.settings.defaultLanguage,
        requireGeofenceClockIn: db.settings.requireGeofenceClockIn,
        pushNotificationsEnabled: db.settings.pushNotificationsEnabled,
      },
    });
  } catch (err) {
    console.error("Mobile sign-in failed", err);
    return jsonError(
      "Sign-in service is temporarily unavailable. Please try again later.",
      503
    );
  }
}
