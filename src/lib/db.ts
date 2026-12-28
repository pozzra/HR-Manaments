import fs from "fs/promises";
import path from "path";
import { neon } from "@neondatabase/serverless";
import { Pool } from "pg";
import type { HRAdminState } from "./hr-defaults";
import { EMPTY_HR_STATE } from "./hr-empty";

const IS_VERCEL = process.env.VERCEL === "1";
const SEED_FILE = path.join(process.cwd(), "data", "hr-database.json");
const DB_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "hr-database.json");
const VERCEL_TMP_FILE = "/tmp/hr-database.json";

const SUPABASE_URL = (
  process.env.SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  ""
).replace(/\/$/, "");
const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "";
const SUPABASE_DB_URL = process.env.SUPABASE_DATABASE_URL || "";
const DATABASE_URL =
  SUPABASE_DB_URL || process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
const STATE_ID = "primary";

export type StorageMode = "supabase" | "neon" | "postgres" | "local" | "fallback";

let memoryFallbackState: HRAdminState | null = null;
let lastStorageMode: StorageMode = IS_VERCEL ? "fallback" : "local";

export function getStorageMode(): StorageMode {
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

/* -------------------------------------------------------------------------- */
/* 1. SUPABASE REST API (SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY / ANON_KEY) */
/* -------------------------------------------------------------------------- */
function hasSupabaseRest(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_KEY);
}

async function readSupabaseRestState(): Promise<HRAdminState | null> {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/hr_app_state?id=eq.${STATE_ID}&select=data&limit=1`,
    {
      cache: "no-store",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        Accept: "application/json",
      },
    }
  );
  if (!res.ok) {
    throw new Error(`Supabase REST read failed (${res.status})`);
  }
  const rows = (await res.json()) as { data?: unknown }[];
  const data = rows?.[0]?.data;
  return isUsableDatabase(data) ? data : null;
}

async function writeSupabaseRestState(data: HRAdminState): Promise<void> {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/hr_app_state?on_conflict=id`,
    {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify({
        id: STATE_ID,
        data,
        updated_at: new Date().toISOString(),
      }),
    }
  );
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Supabase REST write failed (${res.status}): ${errText}`);
  }
}

/* -------------------------------------------------------------------------- */
/* 2. POSTGRES POOL (Supabase Postgres / Standard Postgres via `pg`)          */
/* -------------------------------------------------------------------------- */
let pgPool: Pool | null = null;
let pgSchemaReady: Promise<void> | null = null;

function isNeonUrl(url: string): boolean {
  return url.includes("neon.tech");
}

function getPgPool(): Pool {
  if (!pgPool) {
    pgPool = new Pool({
      connectionString: DATABASE_URL,
      ssl: DATABASE_URL.includes("localhost")
        ? false
        : { rejectUnauthorized: false },
      max: 3,
      idleTimeoutMillis: 10_000,
    });
  }
  return pgPool;
}

async function ensurePgTable() {
  if (!pgSchemaReady) {
    pgSchemaReady = (async () => {
      const pool = getPgPool();
      await pool.query(`
        CREATE TABLE IF NOT EXISTS public.hr_app_state (
          id TEXT PRIMARY KEY CHECK (id = 'primary'),
          data JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `);
    })();
  }
  try {
    await pgSchemaReady;
  } catch (err) {
    pgSchemaReady = null;
    throw err;
  }
}

async function readPgState(): Promise<HRAdminState | null> {
  await ensurePgTable();
  const pool = getPgPool();
  const res = await pool.query(
    `SELECT data FROM public.hr_app_state WHERE id = $1 LIMIT 1`,
    [STATE_ID]
  );
  const data = res.rows[0]?.data as unknown;
  return isUsableDatabase(data) ? data : null;
}

async function writePgState(data: HRAdminState): Promise<void> {
  await ensurePgTable();
  const pool = getPgPool();
  await pool.query(
    `INSERT INTO public.hr_app_state (id, data, updated_at)
     VALUES ($1, $2::jsonb, now())
     ON CONFLICT (id)
     DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
    [STATE_ID, JSON.stringify(data)]
  );
}

/* -------------------------------------------------------------------------- */
/* 3. NEON SERVERLESS POSTGRES                                                */
/* -------------------------------------------------------------------------- */
let neonSchemaReady: Promise<void> | null = null;

function getNeonClient() {
  if (!DATABASE_URL) {
    throw new Error("No Neon DATABASE_URL configured.");
  }
  return neon(DATABASE_URL);
}

async function ensureNeonTable() {
  if (!neonSchemaReady) {
    neonSchemaReady = (async () => {
      const sql = getNeonClient();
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
    await neonSchemaReady;
  } catch (error) {
    neonSchemaReady = null;
    throw error;
  }
}

async function readNeonState(): Promise<HRAdminState | null> {
  await ensureNeonTable();
  const sql = getNeonClient();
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
  await ensureNeonTable();
  const sql = getNeonClient();
  await sql`
    INSERT INTO public.hr_app_state (id, data, updated_at)
    VALUES (${STATE_ID}, ${JSON.stringify(seed)}::jsonb, now())
    ON CONFLICT (id) DO NOTHING
  `;
  return (await readNeonState()) ?? seed;
}

async function writeNeonState(data: HRAdminState): Promise<void> {
  await ensureNeonTable();
  const sql = getNeonClient();
  await sql`
    INSERT INTO public.hr_app_state (id, data, updated_at)
    VALUES (${STATE_ID}, ${JSON.stringify(data)}::jsonb, now())
    ON CONFLICT (id)
    DO UPDATE SET data = EXCLUDED.data, updated_at = now()
  `;
}

/* -------------------------------------------------------------------------- */
/* 4. VERCEL /TMP & LOCAL FILE FALLBACK                                       */
/* -------------------------------------------------------------------------- */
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

async function writeLocalDatabase(data: HRAdminState): Promise<void> {
  await fs.mkdir(DB_DIR, { recursive: true });
  const tmpFile = `${DB_FILE}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(data, null, 2), "utf-8");
  await fs.rename(tmpFile, DB_FILE);
}

/* -------------------------------------------------------------------------- */
/* PUBLIC READ / WRITE API                                                    */
/* -------------------------------------------------------------------------- */
export async function readDatabase(): Promise<HRAdminState> {
  // 1. Try Supabase REST if configured
  if (hasSupabaseRest()) {
    try {
      const stored = await readSupabaseRestState();
      if (stored) {
        lastStorageMode = "supabase";
        await writeVercelFallback(stored);
        return stored;
      }
      const seed = (await readSeedFile()) ?? EMPTY_HR_STATE;
      await writeSupabaseRestState(seed);
      lastStorageMode = "supabase";
      await writeVercelFallback(seed);
      return seed;
    } catch (err) {
      console.warn("Supabase REST read failed, trying Postgres/fallback:", err);
    }
  }

  // 2. Try Postgres (Supabase Postgres / standard pg / Neon)
  if (DATABASE_URL) {
    if (!isNeonUrl(DATABASE_URL)) {
      try {
        const stored = await readPgState();
        if (stored) {
          lastStorageMode = DATABASE_URL.includes("supabase")
            ? "supabase"
            : "postgres";
          await writeVercelFallback(stored);
          return stored;
        }
        const seed = (await readSeedFile()) ?? EMPTY_HR_STATE;
        await writePgState(seed);
        lastStorageMode = DATABASE_URL.includes("supabase")
          ? "supabase"
          : "postgres";
        await writeVercelFallback(seed);
        return seed;
      } catch (err) {
        console.warn("Postgres (pg) read failed, using fallback:", err);
      }
    } else if (IS_VERCEL) {
      try {
        const stored = await readNeonState();
        const resolved = stored ?? (await seedNeonState());
        lastStorageMode = "neon";
        await writeVercelFallback(resolved);
        return resolved;
      } catch (err) {
        console.warn("Neon DB read failed, using fallback:", err);
      }
    }
  }

  // 3. Vercel /tmp fallback
  if (IS_VERCEL) {
    lastStorageMode = "fallback";
    return readVercelFallback();
  }

  // 4. Local development JSON file
  try {
    await fs.mkdir(DB_DIR, { recursive: true });
    const raw = await fs.readFile(DB_FILE, "utf-8");
    const parsed = JSON.parse(raw) as HRAdminState;
    if (isUsableDatabase(parsed)) {
      lastStorageMode = "local";
      return parsed;
    }
  } catch {
    // Initialize local DB below
  }

  const seed = (await readSeedFile()) ?? EMPTY_HR_STATE;
  await writeLocalDatabase(seed);
  lastStorageMode = "local";
  return seed;
}

export async function writeDatabase(data: HRAdminState): Promise<void> {
  if (IS_VERCEL) {
    await writeVercelFallback(data);
  } else {
    await writeLocalDatabase(data);
  }

  // 1. Write to Supabase REST if configured
  if (hasSupabaseRest()) {
    try {
      await writeSupabaseRestState(data);
      lastStorageMode = "supabase";
      return;
    } catch (err) {
      console.warn("Supabase REST write failed:", err);
    }
  }

  // 2. Write to Postgres (Supabase Postgres / standard pg / Neon)
  if (DATABASE_URL) {
    if (!isNeonUrl(DATABASE_URL)) {
      try {
        await writePgState(data);
        lastStorageMode = DATABASE_URL.includes("supabase")
          ? "supabase"
          : "postgres";
        return;
      } catch (err) {
        console.warn("Postgres (pg) write failed:", err);
      }
    } else if (IS_VERCEL) {
      try {
        await writeNeonState(data);
        lastStorageMode = "neon";
        return;
      } catch (err) {
        console.warn("Neon DB write failed:", err);
      }
    }
  }

  lastStorageMode = IS_VERCEL ? "fallback" : "local";
}
