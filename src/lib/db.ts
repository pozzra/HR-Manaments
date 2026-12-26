import fs from "fs/promises";
import os from "os";
import path from "path";
import type { HRAdminState } from "./hr-defaults";
import { EMPTY_HR_STATE } from "./hr-empty";

const IS_VERCEL = process.env.VERCEL === "1";
const DB_DIR = IS_VERCEL
  ? path.join(os.tmpdir(), "hr-data")
  : path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "hr-database.json");

export async function readDatabase(): Promise<HRAdminState> {
  try {
    await fs.mkdir(DB_DIR, { recursive: true });
    const raw = await fs.readFile(DB_FILE, "utf-8");
    const parsed = JSON.parse(raw) as HRAdminState;
    if (parsed && Array.isArray(parsed.users) && parsed.settings) {
      return parsed;
    }
  } catch {
    // Initialize clean empty database if missing
  }
  await writeDatabase(EMPTY_HR_STATE);
  return EMPTY_HR_STATE;
}

export async function writeDatabase(data: HRAdminState): Promise<void> {
  await fs.mkdir(DB_DIR, { recursive: true });
  const tmpFile = `${DB_FILE}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(data, null, 2), "utf-8");
  await fs.rename(tmpFile, DB_FILE);
}
