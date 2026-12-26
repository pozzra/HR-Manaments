import { writeDatabase } from "@/lib/db";
import {
  authenticateMobileRequest,
  filterUserNotifications,
  jsonError,
  jsonOk,
} from "@/lib/mobile-api";

export async function GET(request: Request) {
  try {
    const auth = await authenticateMobileRequest(request);
    if (!auth.ok) return auth.response;

    const { db, user } = auth.ctx;
    const notifications = filterUserNotifications(db.notifications, user);
    const unreadCount = notifications.filter((n) => n.unread).length;

    return jsonOk({
      notifications,
      unreadCount,
    });
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Failed to load notifications",
      500
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await authenticateMobileRequest(request);
    if (!auth.ok) return auth.response;

    const body = (await request.json()) as {
      notificationId?: string;
      markAllRead?: boolean;
    };

    const { db, user } = auth.ctx;
    const userVisibleIds = new Set(
      filterUserNotifications(db.notifications, user).map((n) => n.id)
    );

    if (body.markAllRead) {
      db.notifications = db.notifications.map((n) =>
        userVisibleIds.has(n.id) ? { ...n, unread: false } : n
      );
    } else if (body.notificationId) {
      if (!userVisibleIds.has(body.notificationId)) {
        return jsonError("Notification not found", 404);
      }
      db.notifications = db.notifications.map((n) =>
        n.id === body.notificationId ? { ...n, unread: false } : n
      );
    } else {
      return jsonError("Provide notificationId or markAllRead: true", 400);
    }

    await writeDatabase(db);
    const updated = filterUserNotifications(db.notifications, user);
    return jsonOk({
      unreadCount: updated.filter((n) => n.unread).length,
      notifications: updated,
    });
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Failed to update notifications",
      500
    );
  }
}
