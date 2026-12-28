import { readDatabase, writeDatabase } from "@/lib/db";
import {
  compareSemver,
  detectLatestMobileAppFromGitHub,
} from "@/lib/github-mobile-sync";
import { jsonError, jsonOk } from "@/lib/mobile-api";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const autoApply = searchParams.get("autoApply") === "1";
    const forceSync = searchParams.get("forceSync") === "1";

    const [db, detected] = await Promise.all([
      readDatabase(),
      detectLatestMobileAppFromGitHub(),
    ]);

    const currentVersion = db.settings.mobileAppVersion || "1.0.0";
    const isNewer = compareSemver(detected.version, currentVersion) > 0;
    let updated = false;

    if ((autoApply && isNewer) || forceSync) {
      db.settings = {
        ...db.settings,
        mobileAppVersion: detected.version,
        mobileUpdateUrl:
          detected.updateUrl || db.settings.mobileUpdateUrl || "",
        mobileReleaseNotes:
          detected.releaseNotes || db.settings.mobileReleaseNotes || "",
      };
      try {
        await writeDatabase(db);
      } catch {
        // Still return detected GitHub release even if DB write fails
      }
      updated = true;
    }

    return jsonOk({
      detected,
      isNewer,
      updated,
      settings: {
        mobileAppVersion: db.settings.mobileAppVersion || "1.0.0",
        mobileMinVersion: db.settings.mobileMinVersion || "1.0.0",
        mobileForceUpdate: Boolean(db.settings.mobileForceUpdate),
        mobileUpdateUrl: db.settings.mobileUpdateUrl || "",
        mobileReleaseNotes: db.settings.mobileReleaseNotes || "",
      },
    });
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Failed to sync mobile version",
      500
    );
  }
}
