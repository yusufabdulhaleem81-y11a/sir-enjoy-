import type { Database } from "./db.js";
import { NotFoundError } from "./errors.js";

/**
 * Single-record content: profile, contact info, site settings.
 *
 * Profile and contact follow the same draft/publish model as collections
 * (draft_data holds unpublished edits; publish copies draft → data).
 * Settings apply immediately.
 */

type Row = Record<string, unknown>;

export type SingleKind = "profile" | "contact";

const TABLES: Record<SingleKind, string> = { profile: "profiles", contact: "contact_info" };

export async function getSingle(db: Database, kind: SingleKind, includeDraft = true): Promise<Record<string, unknown> | null> {
  const select = includeDraft ? "id, data, draft_data, published_at, updated_at" : "id, data, published_at, updated_at";
  const result = await db.query<Row>(`SELECT ${select} FROM ${TABLES[kind]} WHERE id = 1`);
  const row = result.rows[0];
  if (!row) return null;
  return {
    data: row.data,
    ...(includeDraft ? { draftData: row.draft_data ?? null } : {}),
    publishedAt: row.published_at ?? null,
    updatedAt: row.updated_at,
  };
}

export async function saveSingleDraft(
  db: Database,
  kind: SingleKind,
  data: Record<string, unknown>,
  publish: boolean,
): Promise<Record<string, unknown>> {
  const table = TABLES[kind];
  return db.withTransaction(async (tx) => {
    const result = await tx.query<Row>(
      `INSERT INTO ${table} (id, data, draft_data, published_at)
       VALUES (1, $1, $2, $3)
       ON CONFLICT (id) DO UPDATE SET
         data = CASE WHEN $4 THEN EXCLUDED.data ELSE ${table}.data END,
         draft_data = EXCLUDED.draft_data,
         published_at = CASE WHEN $4 AND ${table}.published_at IS NULL THEN now() ELSE ${table}.published_at END
       RETURNING *`,
      [publish ? JSON.stringify(data) : JSON.stringify({}), JSON.stringify(data), publish ? new Date() : null, publish],
    );
    const row = result.rows[0];
    return { data: row.data, draftData: row.draft_data ?? null, publishedAt: row.published_at ?? null, updatedAt: row.updated_at };
  });
}

export async function publishSingle(db: Database, kind: SingleKind): Promise<Record<string, unknown>> {
  const table = TABLES[kind];
  return db.withTransaction(async (tx) => {
    const result = await tx.query<Row>(
      `UPDATE ${table}
       SET data = draft_data, published_at = COALESCE(published_at, now())
       WHERE id = 1 AND draft_data IS NOT NULL
       RETURNING *`,
    );
    if (result.rows.length === 0) throw new NotFoundError(`No draft has been saved for ${kind} yet`);
    const row = result.rows[0];
    return { data: row.data, draftData: row.draft_data ?? null, publishedAt: row.published_at ?? null, updatedAt: row.updated_at };
  });
}

export async function discardSingleDraft(db: Database, kind: SingleKind): Promise<void> {
  await db.query(`UPDATE ${TABLES[kind]} SET draft_data = NULL WHERE id = 1`);
}

export async function getSettings(db: Database): Promise<Record<string, unknown> | null> {
  const result = await db.query<Row>("SELECT data, updated_at FROM site_settings WHERE id = 1");
  const row = result.rows[0];
  if (!row) return null;
  return { data: row.data, updatedAt: row.updated_at };
}

export async function saveSettings(db: Database, data: Record<string, unknown>): Promise<Record<string, unknown>> {
  const result = await db.query<Row>(
    `INSERT INTO site_settings (id, data) VALUES (1, $1)
     ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data
     RETURNING data, updated_at`,
    [JSON.stringify(data)],
  );
  const row = result.rows[0];
  return { data: row.data, updatedAt: row.updated_at };
}
