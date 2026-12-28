import { writeDatabase } from "@/lib/db";
import { authenticateMobileRequest, jsonError, jsonOk } from "@/lib/mobile-api";

export async function GET(request: Request) {
  try {
    const auth = await authenticateMobileRequest(request);
    if (!auth.ok) return auth.response;

    const { db, user, sessionId } = auth.ctx;
    const sessions = db.sessions
      .filter((s) => s.userId === user.id)
      .map((s) => ({
        ...s,
        isCurrent: s.id === sessionId,
      }));

    return jsonOk({ sessions });
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Failed to load sessions",
      500
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await authenticateMobileRequest(request);
    if (!auth.ok) return auth.response;

    const { db, user } = auth.ctx;
    const url = new URL(request.url);
    const targetSessionId = url.searchParams.get("sessionId");

    if (targetSessionId) {
      db.sessions = db.sessions.filter(
        (s) => !(s.id === targetSessionId && s.userId === user.id)
      );
      db.revokedSessionIds = [
        targetSessionId,
        ...(db.revokedSessionIds || []),
      ].slice(0, 200);
    } else {
      const removedIds = db.sessions
        .filter((s) => s.userId === user.id)
        .map((s) => s.id);
      db.sessions = db.sessions.filter((s) => s.userId !== user.id);
      db.revokedSessionIds = [
        ...removedIds,
        ...(db.revokedSessionIds || []),
      ].slice(0, 200);
      user.sessionsRevokedAt = Date.now();
    }

    await writeDatabase(db);
    return jsonOk({
      sessions: db.sessions.filter((s) => s.userId === user.id),
    });
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Failed to revoke session",
      500
    );
  }
}
