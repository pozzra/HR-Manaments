import { writeDatabase } from "@/lib/db";
import type { LeaveRequest } from "@/lib/hr-defaults";
import { authenticateMobileRequest, jsonError, jsonOk } from "@/lib/mobile-api";

export async function GET(request: Request) {
  try {
    const auth = await authenticateMobileRequest(request);
    if (!auth.ok) return auth.response;

    const { db, user } = auth.ctx;
    const q = user.leaveQuotas;

    return jsonOk({
      balances: {
        annual: {
          total: q.annualTotal,
          used: q.annualUsed,
          remaining: Math.max(0, q.annualTotal - q.annualUsed),
        },
        special: {
          total: q.specialTotal,
          used: q.specialUsed,
          remaining: Math.max(0, q.specialTotal - q.specialUsed),
        },
        unpaid: {
          total: q.unpaidTotal,
          used: q.unpaidUsed,
          remaining: Math.max(0, q.unpaidTotal - q.unpaidUsed),
        },
        sick: {
          daysUsed: q.sickDays,
        },
      },
      requests: db.leaveRequests.filter((r) => r.userId === user.id),
    });
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Failed to load leave data",
      500
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = await authenticateMobileRequest(request);
    if (!auth.ok) return auth.response;

    const body = (await request.json()) as {
      type?: LeaveRequest["type"];
      dateRange?: string;
      days?: number;
      reason?: string;
    };

    const type = body.type;
    const dateRange = (body.dateRange || "").trim();
    const days = Number(body.days);
    const reason = (body.reason || "").trim();

    if (
      !type ||
      !["Annual", "Special", "Sick", "Unpaid"].includes(type) ||
      !dateRange ||
      !Number.isFinite(days) ||
      days <= 0 ||
      !reason
    ) {
      return jsonError(
        "Valid type (Annual/Special/Sick/Unpaid), dateRange, days (>0), and reason are required",
        400
      );
    }

    const { db, user } = auth.ctx;
    const leaveReq: LeaveRequest = {
      id: `LV-${Date.now()}`,
      userId: user.id,
      employeeName: user.name,
      type,
      dateRange,
      days,
      reason,
      status: "Pending",
    };

    db.leaveRequests = [leaveReq, ...db.leaveRequests];
    db.activities = [
      {
        id: `ACT-${Date.now()}`,
        actor: user.name,
        action: `Requested ${days} day(s) of ${type} leave (${dateRange})`,
        time: "Just now",
        category: "leave",
      },
      ...db.activities.slice(0, 49),
    ];

    await writeDatabase(db);
    return jsonOk({ request: leaveReq }, 201);
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Failed to submit leave request",
      500
    );
  }
}
