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
    const body = (await request.json()) as {
      message?: string;
      imageUrl?: string;
      voiceUrl?: string;
    };
    const message = (body.message || "").trim();
    const imageUrl = body.imageUrl?.trim() || undefined;
    const voiceUrl = body.voiceUrl?.trim() || undefined;

    if (!message && !imageUrl && !voiceUrl) {
      return jsonError("Reply message, image, or voice is required", 400);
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
      ...(imageUrl ? { imageUrl } : {}),
      ...(voiceUrl ? { voiceUrl } : {}),
      time: "Just now",
    };

    const notifText =
      message || (voiceUrl ? "Sent a voice message" : "Sent an image");

    ticket.replies = [...ticket.replies, reply];
    db.notifications = [
      {
        id: `NOTIF-${Date.now()}`,
        title: `${user.name} replied on ${ticket.id}`,
        message: notifText,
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
