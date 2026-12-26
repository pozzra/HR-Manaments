import { writeDatabase } from "@/lib/db";
import type { HelpDeskTicket, TicketPriority } from "@/lib/hr-defaults";
import { authenticateMobileRequest, jsonError, jsonOk } from "@/lib/mobile-api";

export async function GET(request: Request) {
  try {
    const auth = await authenticateMobileRequest(request);
    if (!auth.ok) return auth.response;

    const { db, user } = auth.ctx;
    const url = new URL(request.url);
    const scope = url.searchParams.get("scope") || "my";
    const statusFilter = url.searchParams.get("status");

    const isAdminOrHr =
      user.roleId === "ROLE-ADMIN" || user.roleId === "ROLE-HR";

    let tickets =
      scope === "team" && isAdminOrHr
        ? db.tickets
        : scope === "assigned"
        ? db.tickets.filter(
            (t) => t.assignedTo.toLowerCase() === user.name.toLowerCase()
          )
        : db.tickets.filter(
            (t) =>
              t.requesterId === user.id ||
              t.assignedTo.toLowerCase() === user.name.toLowerCase()
          );

    if (statusFilter && statusFilter !== "All") {
      tickets = tickets.filter((t) => t.status === statusFilter);
    }

    return jsonOk({
      tickets,
      counts: {
        myOpen: db.tickets.filter(
          (t) => t.requesterId === user.id && t.status !== "Resolved"
        ).length,
        teamOpen: db.tickets.filter((t) => t.status === "Open").length,
      },
    });
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Failed to load tickets",
      500
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = await authenticateMobileRequest(request);
    if (!auth.ok) return auth.response;

    const body = (await request.json()) as {
      title?: string;
      supportType?: string;
      issueType?: string;
      priority?: TicketPriority;
      description?: string;
    };

    const title = (body.title || "").trim();
    if (!title) {
      return jsonError("Ticket title is required", 400);
    }

    const { db, user } = auth.ctx;
    const nextNum =
      db.tickets.reduce((max, t) => {
        const n = parseInt(t.id.replace(/\D/g, ""), 10);
        return Number.isFinite(n) && n > max ? n : max;
      }, 0) + 1;
    const id = `IT-${String(nextNum).padStart(5, "0")}`;

    const ticket: HelpDeskTicket = {
      id,
      title,
      supportType: body.supportType?.trim() || "IT Support",
      issueType: body.issueType?.trim() || "Computer / hardware",
      priority: body.priority || "Medium",
      status: "Open",
      requesterId: user.id,
      requesterName: user.name,
      assignedTo: "Unassigned",
      createdAt: new Date().toISOString().replace("T", " ").slice(0, 16),
      replies: body.description?.trim()
        ? [
            {
              id: `REP-${Date.now()}`,
              author: user.name,
              role: "Employee",
              message: body.description.trim(),
              time: "Just now",
            },
          ]
        : [],
    };

    db.tickets = [ticket, ...db.tickets];
    db.notifications = [
      {
        id: `NOTIF-${Date.now()}`,
        title: `New ticket ${id}`,
        message: `${user.name}: ${ticket.supportType} - ${title}`,
        target: user.name,
        type: "IT Update",
        time: "Just now",
        unread: true,
        linkTo: "/help-desk",
      },
      ...db.notifications,
    ];
    db.activities = [
      {
        id: `ACT-${Date.now()}`,
        actor: user.name,
        action: `Created help desk ticket ${id}: ${title}`,
        time: "Just now",
        category: "ticket",
      },
      ...db.activities.slice(0, 49),
    ];

    await writeDatabase(db);
    return jsonOk({ ticket }, 201);
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Failed to create ticket",
      500
    );
  }
}
