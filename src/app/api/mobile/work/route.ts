import { writeDatabase } from "@/lib/db";
import type { WorkTaskStatus } from "@/lib/hr-defaults";
import { authenticateMobileRequest, jsonError, jsonOk } from "@/lib/mobile-api";

export async function GET(request: Request) {
  try {
    const auth = await authenticateMobileRequest(request);
    if (!auth.ok) return auth.response;

    const { db, user } = auth.ctx;
    const tasks = db.workTasks.filter((t) => t.assignedToId === user.id);

    return jsonOk({ tasks });
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Failed to load work tasks",
      500
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await authenticateMobileRequest(request);
    if (!auth.ok) return auth.response;

    const body = (await request.json()) as {
      taskId?: string;
      status?: WorkTaskStatus;
      progress?: number;
      progressNote?: string;
    };

    if (!body.taskId) {
      return jsonError("taskId is required", 400);
    }

    const { db, user } = auth.ctx;
    const task = db.workTasks.find(
      (t) => t.id === body.taskId && t.assignedToId === user.id
    );
    if (!task) {
      return jsonError("Work task not found for this user", 404);
    }

    if (
      body.status &&
      ["Pending", "Processing", "Completed"].includes(body.status)
    ) {
      task.status = body.status;
      if (body.status === "Completed" && body.progress === undefined) {
        task.progress = 100;
      }
    }
    if (typeof body.progress === "number" && Number.isFinite(body.progress)) {
      task.progress = Math.max(0, Math.min(100, Math.round(body.progress)));
    }
    if (body.progressNote !== undefined) {
      task.progressNote = body.progressNote.trim();
    }
    task.updatedAt = new Date().toISOString().replace("T", " ").slice(0, 16);

    db.activities = [
      {
        id: `ACT-${Date.now()}`,
        actor: user.name,
        action: `Updated work task "${task.title}" (${task.status}, ${task.progress}%)`,
        time: "Just now",
        category: "user",
      },
      ...db.activities.slice(0, 49),
    ];

    await writeDatabase(db);
    return jsonOk({ task });
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Failed to update work task",
      500
    );
  }
}
