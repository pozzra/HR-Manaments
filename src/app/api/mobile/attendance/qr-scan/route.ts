import { writeDatabase } from "@/lib/db";
import type { DayStatus, QRScanRecord } from "@/lib/hr-defaults";
import {
  authenticateMobileRequest,
  haversineDistanceKm,
  jsonError,
  jsonOk,
} from "@/lib/mobile-api";

function toMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(":").map((v) => parseInt(v, 10) || 0);
  return h * 60 + m;
}

export async function POST(request: Request) {
  try {
    const auth = await authenticateMobileRequest(request);
    if (!auth.ok) return auth.response;

    const body = (await request.json()) as {
      qrToken?: string;
      action?: "Check-In" | "Check-Out";
      latitude?: number;
      longitude?: number;
      isMockLocation?: boolean;
      deviceInfo?: string;
      deviceDate?: string;
      deviceTime?: string;
    };

    if (body.isMockLocation) {
      return jsonError(
        "Fake GPS / Mock Location detected. Please disable mock location apps to scan QR.",
        403
      );
    }

    const rawToken = (body.qrToken || "").trim();
    const tokenMatch = rawToken.match(/HRQR-[A-Z0-9]+/i);
    const token = tokenMatch ? tokenMatch[0].toUpperCase() : rawToken;
    if (!token) {
      return jsonError("qrToken is required", 400);
    }

    const { db, user } = auth.ctx;
    const qr = db.qrCodes.find(
      (q) => q.token.toLowerCase() === token.toLowerCase()
    );
    if (!qr) {
      return jsonError("Invalid QR code token", 404);
    }
    if (!qr.active) {
      return jsonError("This QR code is disabled", 403);
    }

    let distanceKm: number | undefined;
    if (db.settings.requireGeofenceClockIn) {
      if (
        typeof body.latitude !== "number" ||
        typeof body.longitude !== "number"
      ) {
        return jsonError(
          "Location is off or unavailable. Please enable GPS/Location on your phone.",
          400
        );
      }

      distanceKm = haversineDistanceKm(
        body.latitude,
        body.longitude,
        qr.latitude,
        qr.longitude
      );

      if (distanceKm > qr.radiusKm) {
        return jsonError(
          `Outside allowed geofence (${distanceKm.toFixed(2)} km from ${qr.officeName}; max ${qr.radiusKm} km)`,
          403
        );
      }
    } else if (
      typeof body.latitude === "number" &&
      typeof body.longitude === "number"
    ) {
      distanceKm = haversineDistanceKm(
        body.latitude,
        body.longitude,
        qr.latitude,
        qr.longitude
      );
    }

    const now = new Date();
    const tzDate = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Phnom_Penh",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);
    const tzTime = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Phnom_Penh",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(now);
    const deviceDate = body.deviceDate?.trim() || tzDate;
    const deviceTime = body.deviceTime?.trim() || tzTime;

    const todayLogs = db.qrLogs.filter(
      (l) => l.userId === user.id && l.deviceDate === deviceDate
    );
    const action: "Check-In" | "Check-Out" =
      qr.qrType === "Check-In" || qr.qrType === "Check-Out"
        ? qr.qrType
        : body.action ||
          (todayLogs.some((l) => l.action === "Check-In")
            ? "Check-Out"
            : "Check-In");

    if (
      action === "Check-In" &&
      todayLogs.some((l) => l.action === "Check-In")
    ) {
      return jsonError(
        "You have already checked in today. Only 1 Check-In per day is allowed.",
        409
      );
    }

    if (
      action === "Check-Out" &&
      todayLogs.some((l) => l.action === "Check-Out")
    ) {
      return jsonError(
        "You have already checked out today. Only 1 Check-Out per day is allowed.",
        409
      );
    }

    const scanMinutes = toMinutes(deviceTime.slice(0, 5));
    const startMinutes = toMinutes(qr.workStartTime || "08:00");
    const endMinutes = toMinutes(qr.workEndTime || "17:00");

    let attendanceStatus: DayStatus = "Present";
    let note = `On time (${action})`;

    if (action === "Check-In" && scanMinutes > startMinutes) {
      attendanceStatus = "Late";
      note = `Late by ${scanMinutes - startMinutes} min (Start ${qr.workStartTime})`;
    } else if (action === "Check-Out" && scanMinutes < endMinutes) {
      attendanceStatus = "Late";
      note = `Early Out by ${endMinutes - scanMinutes} min (End ${qr.workEndTime})`;
    }

    const record: QRScanRecord = {
      id: `SCAN-${Date.now()}`,
      qrId: qr.id,
      qrToken: qr.token,
      userId: user.id,
      userName: user.name,
      action,
      deviceDate,
      deviceTime,
      deviceInfo: body.deviceInfo?.trim() || "Kotlin/Android Mobile App",
      deviceLat: body.latitude,
      deviceLng: body.longitude,
      distanceKm,
      attendanceStatus,
      note,
    };

    qr.scannedBy = [record, ...qr.scannedBy];
    db.qrLogs = [record, ...db.qrLogs];
    user.todayAttendance = attendanceStatus;

    db.notifications = [
      {
        id: `NOTIF-${Date.now()}`,
        title: `QR ${action}: ${user.name}`,
        message: `${deviceDate} ${deviceTime} · ${attendanceStatus} (${note})`,
        target: user.name,
        type: "Announcement",
        time: "Just now",
        unread: true,
        linkTo: "/attendance",
      },
      ...db.notifications,
    ];

    db.activities = [
      {
        id: `ACT-${Date.now()}`,
        actor: user.name,
        action: `QR ${action} (${attendanceStatus}) via ${qr.label}`,
        time: `${deviceDate} ${deviceTime}`,
        category: "attendance",
      },
      ...db.activities.slice(0, 49),
    ];

    await writeDatabase(db);

    return jsonOk({
      record,
      todayAttendance: user.todayAttendance,
      distanceKm: distanceKm ?? null,
    });
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "QR scan failed",
      500
    );
  }
}
