import { readDatabase } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/mobile-api";

export async function GET() {
  try {
    const db = await readDatabase();
    return jsonOk({
      companyName: db.settings.companyName || "HR Management",
      companyLogo: db.settings.companyLogo || null,
    });
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Failed to load company info",
      500
    );
  }
}
