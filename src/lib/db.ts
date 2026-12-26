import fs from "fs/promises";
import path from "path";
import type { HRAdminState } from "./hr-defaults";
import { EMPTY_HR_STATE } from "./hr-empty";

const IS_VERCEL = process.env.VERCEL === "1";
const SEED_FILE = path.join(process.cwd(), "data", "hr-database.json");
const DB_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "hr-database.json");
const SUPABASE_URL = process.env.SUPABASE_URL?.replace(/\/$/, "");
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const STATE_TABLE = "hr_app_state";
const STATE_ID = "primary";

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

function requireSupabaseConfig() {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    throw new Error(
      "Persistent database is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
    );
  }
  return { url: SUPABASE_URL, key: SUPABASE_SERVICE_KEY };
}

async function supabaseRequest<T>(route: string, init?: RequestInit): Promise<T> {
  const { url, key } = requireSupabaseConfig();
  const response = await fetch(`${url}/rest/v1/${route}`, {
    ...init,
    cache: "no-store",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  if (!response.ok) {
    // Do not include provider response bodies: they can contain project details.
    throw new Error(`Persistent database request failed (${response.status}).`);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

type StoredStateRow = { data: HRAdminState };

async function readSupabaseState(): Promise<HRAdminState | null> {
  const rows = await supabaseRequest<StoredStateRow[]>(
    `${STATE_TABLE}?id=eq.${STATE_ID}&select=data`
  );
  return rows.length > 0 && isUsableDatabase(rows[0].data)
    ? rows[0].data
    : null;
}

async function seedSupabaseState() {
  const seed = (await readSeedFile()) ?? EMPTY_HR_STATE;
  await supabaseRequest(
    `${STATE_TABLE}?on_conflict=id`,
    {
      method: "POST",
      headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
      body: JSON.stringify({
        id: STATE_ID,
        data: seed,
        updated_at: new Date().toISOString(),
      }),
    }
  );

  // Another function instance may have initialized the row at the same time.
  return (await readSupabaseState()) ?? seed;
}

export async function readDatabase(): Promise<HRAdminState> {
  if (IS_VERCEL) {
    const stored = await readSupabaseState();
    return stored ?? seedSupabaseState();
  }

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
    await supabaseRequest(
      `${STATE_TABLE}?on_conflict=id`,
      {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({
          id: STATE_ID,
          data,
          updated_at: new Date().toISOString(),
        }),
      }
    );
    return;
  }

  await writeLocalDatabase(data);
}
