import { writeDatabase } from "@/lib/db";
import { authenticateMobileRequest, jsonError, jsonOk } from "@/lib/mobile-api";

export async function POST(request: Request) {
  try {
    const auth = await authenticateMobileRequest(request);
    if (!auth.ok) return auth.response;

    const { db, user, sessionId } = auth.ctx;
    db.sessions = db.sessions.filter((s) => s.id !== sessionId);
    db.activities = [
      {
        id: `ACT-${Date.now()}`,
        actor: user.name,
        action: "Signed out from mobile app",
        time: new Date().toISOString().replace("T", " ").slice(0, 19),
        category: "security",
      },
      ...db.activities.slice(0, 49),
    ];

    await writeDatabase(db);
    return jsonOk({ message: "Signed out successfully" });
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Failed to sign out",
      500
    );
  }
}
