import crypto from "crypto";
import { NextResponse } from "next/server";
import { readDatabase } from "./db";
import type {
  BannedDeviceItem,
  EmployeeUser,
  HRAdminState,
  NotificationItem,
} from "./hr-defaults";

const TOKEN_SECRET =
  process.env.MOBILE_API_SECRET || "hr-management-mobile-v1-secret";

export interface MobileTokenPayload {
  userId: string;
  sessionId: string;
  iat: number;
}

export function jsonOk<T extends Record<string, unknown>>(
  data: T,
  status = 200
) {
  return NextResponse.json({ ok: true, ...data }, { status });
}

export function jsonError(error: string, status = 400) {
  return NextResponse.json({ ok: false, error }, { status });
}

export function sanitizeUser(user: EmployeeUser): Omit<EmployeeUser, "password"> {
  const { password: _password, ...safeUser } = user;
  void _password;
  return safeUser;
}

export function signMobileToken(payload: MobileTokenPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", TOKEN_SECRET)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyMobileToken(token: string): MobileTokenPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", TOKEN_SECRET)
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf-8")
    ) as MobileTokenPayload;
    if (!parsed.userId || !parsed.sessionId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function getClientMeta(request: Request) {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  const rawIp = forwardedFor?.split(",")[0]?.trim() || realIp?.trim() || "127.0.0.1";
  const ipAddress = rawIp === "::1" ? "127.0.0.1" : rawIp;

  const city = request.headers.get("x-vercel-ip-city");
  const country = request.headers.get("x-vercel-ip-country");
  const locationParts = [
    city ? decodeURIComponent(city) : "",
    country ? decodeURIComponent(country) : "",
  ].filter(Boolean);

  return {
    ipAddress,
    location:
      locationParts.length > 0
        ? locationParts.join(", ")
        : "Local / Office Network",
    userAgent: request.headers.get("user-agent") || "Kotlin/Android App",
  };
}

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(4));
}

export function filterUserNotifications(
  notifications: NotificationItem[],
  user: EmployeeUser
): NotificationItem[] {
  const lowerName = user.name.toLowerCase();
  const lowerDept = user.department.toLowerCase();

  return notifications.filter((item) => {
    const target = item.target.trim().toLowerCase();
    return (
      target === "all" ||
      target === "all mobile users" ||
      target === "all users" ||
      target === lowerDept ||
      target === lowerName ||
      target === user.id.toLowerCase()
    );
  });
}

export interface MobileAuthContext {
  db: HRAdminState;
  user: EmployeeUser;
  sessionId: string;
}

export function findBannedDevice(
  db: HRAdminState,
  deviceId?: string | null,
  deviceModel?: string | null
): BannedDeviceItem | null {
  const list = db.bannedDevices || [];
  const cleanId = (deviceId || "").trim().toLowerCase();
  const cleanModel = (deviceModel || "").trim().toLowerCase();
  return (
    list.find((b) => {
      const bId = (b.deviceId || "").trim().toLowerCase();
      const bModel = (b.deviceModel || "").trim().toLowerCase();
      if (cleanId && bId && bId === cleanId) return true;
      if (cleanModel && bModel && bModel === cleanModel && (!bId || !cleanId)) {
        return true;
      }
      return false;
    }) || null
  );
}

export async function authenticateMobileRequest(
  request: Request
): Promise<
  | { ok: true; ctx: MobileAuthContext }
  | { ok: false; response: NextResponse }
> {
  const authHeader = request.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return {
      ok: false,
      response: jsonError("Missing or invalid Authorization Bearer token", 401),
    };
  }

  const token = authHeader.slice(7).trim();
  const payload = verifyMobileToken(token);
  if (!payload) {
    return {
      ok: false,
      response: jsonError("Invalid or expired mobile token", 401),
    };
  }

  const db = await readDatabase();
  const user = db.users.find((u) => u.id === payload.userId);
  if (!user) {
    return {
      ok: false,
      response: jsonError("User account not found", 401),
    };
  }

  if (user.status !== "Active") {
    return {
      ok: false,
      response: jsonError("User account is inactive", 403),
    };
  }

  // The session record is advisory only. On Vercel the database lives in
  // per-instance /tmp storage, so a session written by the instance that
  // handled the login is routinely missing on the next request. The signed
  // token plus the active user are the source of truth; otherwise the app is
  // signed out right after signing in.
  return {
    ok: true,
    ctx: { db, user, sessionId: payload.sessionId },
  };
}
