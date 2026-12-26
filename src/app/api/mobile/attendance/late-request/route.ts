import { writeDatabase } from "@/lib/db";
import type { LateRequest } from "@/lib/hr-defaults";
import { authenticateMobileRequest, jsonError, jsonOk } from "@/lib/mobile-api";

export async function POST(request: Request) {
  try {
    const auth = await authenticateMobileRequest(request);
    if (!auth.ok) return auth.response;

    const body = (await request.json()) as {
      date?: string;
      expectedTime?: string;
      reason?: string;
    };

    const date = (body.date || "").trim() || new Date().toISOString().slice(0, 10);
    const expectedTime = (body.expectedTime || "").trim();
    const reason = (body.reason || "").trim();

    if (!expectedTime || !reason) {
      return jsonError("expectedTime and reason are required", 400);
    }

    const { db, user } = auth.ctx;
    const lateReq: LateRequest = {
      id: `LATE-${Date.now()}`,
      userId: user.id,
      employeeName: user.name,
      date,
      expectedTime,
      reason,
      status: "Pending",
    };

    db.lateRequests = [lateReq, ...db.lateRequests];
    db.notifications = [
      {
        id: `NOTIF-${Date.now()}`,
        title: `Late Request: ${user.name}`,
        message: `${date} at ${expectedTime} — ${reason}`,
        target: "All Mobile Users",
        type: "Alert",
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
        action: `Submitted late arrival request for ${date} (${expectedTime})`,
        time: "Just now",
        category: "attendance",
      },
      ...db.activities.slice(0, 49),
    ];

    await writeDatabase(db);
    return jsonOk({ request: lateReq }, 201);
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Failed to submit late request",
      500
    );
  }
}
