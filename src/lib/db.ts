import fs from "fs/promises";
import path from "path";
import { neon } from "@neondatabase/serverless";
import type { HRAdminState } from "./hr-defaults";
import { EMPTY_HR_STATE } from "./hr-empty";

const IS_VERCEL = process.env.VERCEL === "1";
const SEED_FILE = path.join(process.cwd(), "data", "hr-database.json");
const DB_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "hr-database.json");
const VERCEL_TMP_FILE = "/tmp/hr-database.json";
const DATABASE_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL;
const STATE_ID = "primary";

let memoryFallbackState: HRAdminState | null = null;
let lastStorageMode: "neon" | "local" | "fallback" = IS_VERCEL
  ? "neon"
  : "local";

export function getStorageMode(): "neon" | "local" | "fallback" {
  return lastStorageMode;
}

function isUsableDatabase(value: unknown): value is HRAdminState {
  const db = value as HRAdminState | null;
  return (
    !!db &&
    Array.isArray(db.users) &&
    typeof db.settings === "object" &&
    db.settings !== null
  );
}

async function readSeedFile(): Promise<HRAdminState | null> {
  try {
    const raw = await fs.readFile(SEED_FILE, "utf-8");
    const parsed = JSON.parse(raw) as HRAdminState;
    return isUsableDatabase(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function getPostgresClient() {
  if (!DATABASE_URL) {
    throw new Error("The Vercel Neon database is not connected to this deployment.");
  }

  return neon(DATABASE_URL);
}

let schemaReady: Promise<void> | null = null;

async function ensureStateTable() {
  if (!schemaReady) {
    schemaReady = (async () => {
      const sql = getPostgresClient();
      await sql`
        CREATE TABLE IF NOT EXISTS public.hr_app_state (
          id TEXT PRIMARY KEY CHECK (id = 'primary'),
          data JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
    })();
  }

  try {
    await schemaReady;
  } catch (error) {
    schemaReady = null;
    throw error;
  }
}

async function readNeonState(): Promise<HRAdminState | null> {
  await ensureStateTable();
  const sql = getPostgresClient();
  const rows = await sql`
    SELECT data
    FROM public.hr_app_state
    WHERE id = ${STATE_ID}
    LIMIT 1
  `;
  const data = rows[0]?.data as unknown;
  return isUsableDatabase(data) ? data : null;
}

async function seedNeonState() {
  const seed = (await readSeedFile()) ?? EMPTY_HR_STATE;
  await ensureStateTable();
  const sql = getPostgresClient();
  await sql`
    INSERT INTO public.hr_app_state (id, data, updated_at)
    VALUES (${STATE_ID}, ${JSON.stringify(seed)}::jsonb, now())
    ON CONFLICT (id) DO NOTHING
  `;

  // Another function instance may have initialized the row at the same time.
  return (await readNeonState()) ?? seed;
}

async function readVercelFallback(): Promise<HRAdminState> {
  if (memoryFallbackState && isUsableDatabase(memoryFallbackState)) {
    return memoryFallbackState;
  }
  try {
    const raw = await fs.readFile(VERCEL_TMP_FILE, "utf-8");
    const parsed = JSON.parse(raw) as HRAdminState;
    if (isUsableDatabase(parsed)) {
      memoryFallbackState = parsed;
      return parsed;
    }
  } catch {
    // Ignore missing /tmp file
  }
  const seed = (await readSeedFile()) ?? EMPTY_HR_STATE;
  memoryFallbackState = seed;
  return seed;
}

async function writeVercelFallback(data: HRAdminState): Promise<void> {
  memoryFallbackState = data;
  try {
    await fs.writeFile(VERCEL_TMP_FILE, JSON.stringify(data), "utf-8");
  } catch {
    // Ignore /tmp write error
  }
}

export async function readDatabase(): Promise<HRAdminState> {
  if (IS_VERCEL) {
    try {
      const stored = await readNeonState();
      const resolved = stored ?? (await seedNeonState());
      lastStorageMode = "neon";
      await writeVercelFallback(resolved);
      return resolved;
    } catch (err) {
      lastStorageMode = "fallback";
      console.warn("Neon DB read failed, using Vercel fallback:", err);
      return readVercelFallback();
    }
  }
  lastStorageMode = "local";

  try {
    await fs.mkdir(DB_DIR, { recursive: true });
    const raw = await fs.readFile(DB_FILE, "utf-8");
    const parsed = JSON.parse(raw) as HRAdminState;
    if (isUsableDatabase(parsed)) return parsed;
  } catch {
    // Initialize the local development database below.
  }

  const seed = (await readSeedFile()) ?? EMPTY_HR_STATE;
  await writeLocalDatabase(seed);
  return seed;
}

async function writeLocalDatabase(data: HRAdminState): Promise<void> {
  await fs.mkdir(DB_DIR, { recursive: true });
  const tmpFile = `${DB_FILE}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(data, null, 2), "utf-8");
  await fs.rename(tmpFile, DB_FILE);
}

export async function writeDatabase(data: HRAdminState): Promise<void> {
  if (IS_VERCEL) {
    await writeVercelFallback(data);
    try {
      await ensureStateTable();
      const sql = getPostgresClient();
      await sql`
        INSERT INTO public.hr_app_state (id, data, updated_at)
        VALUES (${STATE_ID}, ${JSON.stringify(data)}::jsonb, now())
        ON CONFLICT (id)
        DO UPDATE SET data = EXCLUDED.data, updated_at = now()
      `;
      lastStorageMode = "neon";
    } catch (err) {
      lastStorageMode = "fallback";
      console.warn("Neon DB write failed, persisted to Vercel /tmp fallback:", err);
    }
    return;
  }

  lastStorageMode = "local";
  await writeLocalDatabase(data);
}
