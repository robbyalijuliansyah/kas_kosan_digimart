import { neon } from '@neondatabase/serverless';
import { SEED_DATA } from '../src/data/seedData.js';
import type { KosDataset } from '../src/types/kas';

export const DEFAULT_PIN_SHA256 =
  '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92';

export function getSql() {
  const connectionString =
    process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL environment variable is not configured.');
  }
  return neon(connectionString);
}

let schemaReady = false;

export async function ensureSchema(sql: ReturnType<typeof getSql>) {
  if (schemaReady) return;
  try {
    const check = await sql`SELECT to_regclass('public.kaskosan_store') AS tbl`;
    const exists = Boolean((check[0] as { tbl?: string | null } | undefined)?.tbl);
    if (!exists) {
      await sql`
        CREATE TABLE IF NOT EXISTS kaskosan_store (
          key TEXT PRIMARY KEY,
          value JSONB NOT NULL,
          version INTEGER NOT NULL DEFAULT 1,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
    }
    schemaReady = true;
  } catch (err: unknown) {
    // Abaikan race condition CREATE TABLE IF NOT EXISTS antar cold-start bersamaan
    const code = (err as { code?: string } | null)?.code;
    if (code === '23505' || code === '42P07') {
      schemaReady = true;
      return;
    }
    throw err;
  }
}

export async function getStoredAdminPinHash(
  sql: ReturnType<typeof getSql>
): Promise<string> {
  await ensureSchema(sql);
  const rows = await sql`
    SELECT value FROM kaskosan_store WHERE key = 'admin_pin_hash' LIMIT 1
  `;
  const row = rows[0] as { value?: { sha256?: string } } | undefined;
  const hash = row?.value?.sha256;
  if (typeof hash === 'string' && /^[a-f0-9]{64}$/i.test(hash)) {
    return hash.toLowerCase();
  }
  return DEFAULT_PIN_SHA256;
}

export async function setStoredAdminPinHash(
  sql: ReturnType<typeof getSql>,
  sha256: string
): Promise<void> {
  await ensureSchema(sql);
  const payload = JSON.stringify({ sha256: sha256.toLowerCase() });
  await sql`
    INSERT INTO kaskosan_store (key, value, version, updated_at)
    VALUES ('admin_pin_hash', ${payload}::jsonb, 1, NOW())
    ON CONFLICT (key) DO UPDATE SET
      value = EXCLUDED.value,
      version = kaskosan_store.version + 1,
      updated_at = NOW()
  `;
}

export interface StoredDatasetRecord {
  dataset: KosDataset;
  version: number;
  updatedAt: string;
}

export async function getOrSeedDataset(
  sql: ReturnType<typeof getSql>
): Promise<StoredDatasetRecord> {
  await ensureSchema(sql);
  const rows = await sql`
    SELECT value, version, updated_at
    FROM kaskosan_store
    WHERE key = 'dataset'
    LIMIT 1
  `;

  if (rows.length > 0) {
    const row = rows[0] as {
      value: KosDataset;
      version: number;
      updated_at: string;
    };
    return {
      dataset: row.value,
      version: Number(row.version) || 1,
      updatedAt: new Date(row.updated_at).toISOString(),
    };
  }

  // Seed awal dari Kosan.xlsx (SEED_DATA) jika database masih kosong
  const initialJson = JSON.stringify(SEED_DATA);
  const inserted = await sql`
    INSERT INTO kaskosan_store (key, value, version, updated_at)
    VALUES ('dataset', ${initialJson}::jsonb, 1, NOW())
    ON CONFLICT (key) DO UPDATE SET key = EXCLUDED.key
    RETURNING value, version, updated_at
  `;
  const row = inserted[0] as {
    value: KosDataset;
    version: number;
    updated_at: string;
  };
  return {
    dataset: row.value,
    version: Number(row.version) || 1,
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

export async function saveDatasetRecord(
  sql: ReturnType<typeof getSql>,
  dataset: KosDataset
): Promise<StoredDatasetRecord> {
  await ensureSchema(sql);
  const syncedDataset: KosDataset = {
    ...dataset,
    lastSyncedAt: new Date().toISOString(),
  };
  const json = JSON.stringify(syncedDataset);

  const rows = await sql`
    INSERT INTO kaskosan_store (key, value, version, updated_at)
    VALUES ('dataset', ${json}::jsonb, 1, NOW())
    ON CONFLICT (key) DO UPDATE SET
      value = EXCLUDED.value,
      version = kaskosan_store.version + 1,
      updated_at = NOW()
    RETURNING value, version, updated_at
  `;

  const row = rows[0] as {
    value: KosDataset;
    version: number;
    updated_at: string;
  };

  return {
    dataset: row.value,
    version: Number(row.version) || 1,
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}
