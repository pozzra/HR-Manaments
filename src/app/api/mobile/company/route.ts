import { readDatabase } from "@/lib/db";
import { autoSyncMobileVersionIfEnabled } from "@/lib/github-mobile-sync";
import { findBannedDevice, jsonError, jsonOk } from "@/lib/mobile-api";

export async function GET(request: Request) {
  try {
    const db = await readDatabase();
    await autoSyncMobileVersionIfEnabled(db);

    const deviceId = request.headers.get("x-device-id")?.trim();
    const deviceModel = request.headers.get("x-device-model")?.trim();
    const banned = findBannedDevice(db, deviceId, deviceModel);

    return jsonOk({
      companyName: db.settings.companyName || "HR Management",
      companyLogo: db.settings.companyLogo || null,
      supportEmail: db.settings.supportEmail || "support@company.com",
      maintenanceMode: Boolean(db.settings.maintenanceMode),
      maintenanceMessage:
        db.settings.maintenanceMessage ||
        "System is currently under scheduled maintenance. Please try again shortly.",
      deviceBanned: Boolean(banned),
      banReason: banned?.reason || "",
      mobileApp: {
        latestVersion: db.settings.mobileAppVersion || "1.0.0",
        minVersion: db.settings.mobileMinVersion || "1.0.0",
        forceUpdate: Boolean(db.settings.mobileForceUpdate),
        autoSyncGitHub: db.settings.mobileAutoSyncGitHub !== false,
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
