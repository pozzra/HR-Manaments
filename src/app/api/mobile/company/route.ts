import { readDatabase, writeDatabase } from "@/lib/db";
import {
  compareSemver,
  detectLatestMobileAppFromGitHub,
} from "@/lib/github-mobile-sync";
import { jsonError, jsonOk } from "@/lib/mobile-api";

let lastGitHubCheckAt = 0;
const GITHUB_CHECK_INTERVAL_MS = 60_000;

export async function GET() {
  try {
    const db = await readDatabase();

    const autoSync = db.settings.mobileAutoSyncGitHub !== false;
    const now = Date.now();
    if (autoSync && now - lastGitHubCheckAt > GITHUB_CHECK_INTERVAL_MS) {
      lastGitHubCheckAt = now;
      try {
        const detected = await detectLatestMobileAppFromGitHub();
        const currentVersion = db.settings.mobileAppVersion || "1.0.0";
        if (compareSemver(detected.version, currentVersion) > 0) {
          db.settings = {
            ...db.settings,
            mobileAppVersion: detected.version,
            mobileUpdateUrl:
              detected.updateUrl || db.settings.mobileUpdateUrl || "",
            mobileReleaseNotes:
              detected.releaseNotes || db.settings.mobileReleaseNotes || "",
          };
          await writeDatabase(db);
        }
      } catch {
        // Keep current DB settings if GitHub check fails
      }
    }

    return jsonOk({
      companyName: db.settings.companyName || "HR Management",
      companyLogo: db.settings.companyLogo || null,
      supportEmail: db.settings.supportEmail || "support@company.com",
      maintenanceMode: Boolean(db.settings.maintenanceMode),
      maintenanceMessage:
        db.settings.maintenanceMessage ||
        "System is currently under scheduled maintenance. Please try again shortly.",
      mobileApp: {
        latestVersion: db.settings.mobileAppVersion || "1.0.0",
        minVersion: db.settings.mobileMinVersion || "1.0.0",
        forceUpdate: Boolean(db.settings.mobileForceUpdate),
        autoSyncGitHub: autoSync,
        updateUrl: db.settings.mobileUpdateUrl || "",
        releaseNotes: db.settings.mobileReleaseNotes || "",
      },
    });
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Failed to load company info",
      500
    );
  }
}
