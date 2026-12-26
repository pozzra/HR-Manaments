import { writeDatabase } from "@/lib/db";
import { authenticateMobileRequest, jsonError, jsonOk } from "@/lib/mobile-api";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await authenticateMobileRequest(request);
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const body = (await request.json()) as { message?: string };
    const message = (body.message || "").trim();

    if (!message) {
      return jsonError("Reply message is required", 400);
    }

    const { db, user } = auth.ctx;
    const ticket = db.tickets.find((t) => t.id === id);
    if (!ticket) {
      return jsonError(`Ticket ${id} not found`, 404);
    }

    const reply = {
      id: `REP-${Date.now()}`,
      author: user.name,
      role: "Employee" as const,
      message,
      time: "Just now",
    };

    ticket.replies = [...ticket.replies, reply];
    db.notifications = [
      {
        id: `NOTIF-${Date.now()}`,
        title: `${user.name} replied on ${ticket.id}`,
        message,
        target: "All Mobile Users",
        type: "IT Update",
        time: "Just now",
        unread: true,
        linkTo: "/help-desk",
      },
      ...db.notifications,
    ];

    await writeDatabase(db);
    return jsonOk({ ticket, reply }, 201);
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Failed to reply to ticket",
      500
    );
  }
}
