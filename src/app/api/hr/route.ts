import { NextResponse } from "next/server";
import { getStorageMode, readDatabase, writeDatabase } from "@/lib/db";
import { EMPTY_HR_STATE } from "@/lib/hr-empty";
import type { HRAdminState } from "@/lib/hr-defaults";
import { autoSyncMobileVersionIfEnabled } from "@/lib/github-mobile-sync";

export async function GET() {
  try {
    const data = await readDatabase();
    await autoSyncMobileVersionIfEnabled(data);
    return NextResponse.json({ ok: true, data, storageMode: getStorageMode() });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "DB read error" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as { data?: HRAdminState };
    if (!body?.data || !Array.isArray(body.data.users)) {
      return NextResponse.json(
        { ok: false, error: "Invalid database payload" },
        { status: 400 }
      );
    }
    await writeDatabase(body.data);
    return NextResponse.json({
      ok: true,
      savedAt: new Date().toISOString(),
      storageMode: getStorageMode(),
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "DB write error" },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    await writeDatabase(EMPTY_HR_STATE);
    return NextResponse.json({ ok: true, data: EMPTY_HR_STATE });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "DB reset error" },
      { status: 500 }
    );
  }
}
