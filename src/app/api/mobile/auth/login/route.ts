import { readDatabase, writeDatabase } from "@/lib/db";
import type { ActiveSessionItem } from "@/lib/hr-defaults";
import {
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
      deviceModel?: string;
      os?: string;
    };

    const identifier = (body.email || body.username || "").trim().toLowerCase();
    const password = (body.password || "").trim();

    if (!identifier || !password) {
      return jsonError("Email/username and password are required", 400);
    }

    const db = await readDatabase();
    if (db.settings.maintenanceMode) {
      return jsonError(
        "System is currently in maintenance mode. Please try again later.",
        503
      );
    }

    let user = db.users.find(
      (u) =>
        u.email.trim().toLowerCase() === identifier ||
        u.name.trim().toLowerCase() === identifier
    );

    if (
      !user &&
      (identifier === "admin@company.com" || identifier === "admin") &&
      password === "admin123"
    ) {
      user = db.users.find((u) => u.roleId === "ROLE-ADMIN");
      if (!user) {
        user = {
          id: "USR-ADMIN",
          name: "HR Admin",
          email: "admin@company.com",
          password: "admin123",
          role: "HR Controller Admin",
          roleId: "ROLE-ADMIN",
          department: "HR",
          status: "Active",
          initials: "HA",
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
      }
    }

    if (!user) {
      return jsonError("Invalid credentials", 401);
    }

    const expectedPassword = (user.password || "123456").trim();
    if (password !== expectedPassword) {
      return jsonError("Invalid credentials", 401);
    }

    if (user.status !== "Active") {
      return jsonError("Your account is inactive. Contact HR Admin.", 403);
    }

    const meta = getClientMeta(request);
    const now = new Date();
    const loginTime = now.toISOString().replace("T", " ").slice(0, 19);
    const sessionId = `MOB-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const newSession: ActiveSessionItem = {
      id: sessionId,
      userId: user.id,
      employeeName: user.name,
      deviceModel: body.deviceModel?.trim() || "Android Mobile Device",
      os: body.os?.trim() || meta.userAgent,
      ipAddress: meta.ipAddress,
      location: meta.location,
      loginTime,
    };

    user.lastMobileLogin = loginTime;
    db.sessions = [newSession, ...db.sessions];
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
    return jsonError(
      err instanceof Error ? err.message : "Failed to sign in",
      500
    );
  }
}
