import type { Database, Transaction } from "./db.js";
import { NotFoundError } from "./errors.js";

/**
 * Content collection services — the draft/publish engine shared by the four
 * collections (career, ventures, achievements, publications).
 *
 * Plain columns always hold the LIVE (published) version; unpublished edits
 * accumulate in draft_data (a full validated payload). Publishing applies the
 * draft to the live columns atomically. Unpublishing only hides the record —
 * the public API filters on is_published.
 *
 * Table/column identifiers come exclusively from the internal FIELD maps —
 * never from user input — and all values are parameterised.
 */

export type CollectionKey = "career" | "ventures" | "achievements" | "publications";

export const COLLECTIONS: Record<CollectionKey, string> = {
  career: "career_items",
  ventures: "ventures",
  achievements: "achievements",
  publications: "publications",
};

type FieldType = "text" | "bool" | "int" | "json";

interface FieldDef {
  jsonKey: string;
  column: string;
  type: FieldType;
  searchable?: boolean;
  title?: boolean;
}

const COMMON_FIELDS: FieldDef[] = [
  { jsonKey: "imageMediaId", column: "image_media_id", type: "text" },
  { jsonKey: "imageUrl", column: "image_url", type: "text" },
  { jsonKey: "imageAlt", column: "image_alt", type: "text" },
  { jsonKey: "sortOrder", column: "sort_order", type: "int" },
];

export const COLLECTION_FIELDS: Record<CollectionKey, FieldDef[]> = {
  career: [
    { jsonKey: "period", column: "period", type: "text", searchable: true },
    { jsonKey: "role", column: "role", type: "text", searchable: true, title: true },
    { jsonKey: "organisation", column: "organisation", type: "text", searchable: true },
    { jsonKey: "summary", column: "summary", type: "text", searchable: true },
    { jsonKey: "highlights", column: "highlights", type: "json" },
    ...COMMON_FIELDS,
  ],
  ventures: [
    { jsonKey: "name", column: "name", type: "text", searchable: true, title: true },
    { jsonKey: "sector", column: "sector", type: "text", searchable: true },
    { jsonKey: "role", column: "role", type: "text", searchable: true },
    { jsonKey: "description", column: "description", type: "text", searchable: true },
    { jsonKey: "website", column: "website", type: "text" },
    ...COMMON_FIELDS,
  ],
  achievements: [
    { jsonKey: "title", column: "title", type: "text", searchable: true, title: true },
    { jsonKey: "organisation", column: "organisation", type: "text", searchable: true },
    { jsonKey: "period", column: "period", type: "text" },
    { jsonKey: "category", column: "category", type: "text" },
    { jsonKey: "description", column: "description", type: "text", searchable: true },
    ...COMMON_FIELDS,
  ],
  publications: [
    { jsonKey: "title", column: "title", type: "text", searchable: true, title: true },
    { jsonKey: "outlet", column: "outlet", type: "text", searchable: true },
    { jsonKey: "dateLabel", column: "date_label", type: "text" },
    { jsonKey: "category", column: "category", type: "text" },
    { jsonKey: "description", column: "description", type: "text", searchable: true },
    { jsonKey: "url", column: "url", type: "text" },
    { jsonKey: "isFeatured", column: "is_featured", type: "bool" },
    ...COMMON_FIELDS,
  ],
};

const TABLES = COLLECTIONS;

/** Converts validated API data to the canonical DB payload with media URLs resolved. */
export function toDbPayload(
  _collection: CollectionKey,
  data: Record<string, unknown>,
  resolvedImageUrl: string | null,
): Record<string, unknown> {
  return {
    ...data,
    imageUrl: data.imageMediaId ? resolvedImageUrl : (data.imageUrl ?? null),
  };
}

type Row = Record<string, unknown>;

function shapeRow(row: Row): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    out[key.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase())] = value;
  }
  return out;
}

/** Normalises a validated API payload into ordered DB values. */
export function payloadToValues(collection: CollectionKey, payload: Record<string, unknown>): unknown[] {
  return COLLECTION_FIELDS[collection].map((field) => {
    const value = payload[field.jsonKey];
    if (field.type === "json") return JSON.stringify(value ?? []);
    if (value === undefined) return field.type === "bool" ? false : field.type === "int" ? 0 : null;
    if (field.type === "text") return value === null ? null : String(value);
    return value;
  });
}

interface ListOptions {
  q?: string;
  status?: "all" | "published" | "draft";
  limit: number;
  offset: number;
}

export async function listCollection(
  db: Database,
  collection: CollectionKey,
  options: ListOptions,
): Promise<{ items: Record<string, unknown>[]; total: number }> {
  const table = TABLES[collection];
  const params: unknown[] = [];
  const where: string[] = [];

  if (options.status === "published") where.push("is_published = true");
  if (options.status === "draft") where.push("is_published = false");

  if (options.q) {
    params.push(`%${options.q}%`);
    const searchable = COLLECTION_FIELDS[collection].filter((f) => f.searchable);
    where.push(
      `(${searchable.map((f) => `coalesce(${f.column}, '') ILIKE $${params.length}`).join(" OR ")})`,
    );
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";
  const totalResult = await db.query<{ count: string }>(
    `SELECT count(*)::text AS count FROM ${table} ${whereSql}`,
    params,
  );
  const total = Number(totalResult.rows[0]?.count ?? 0);

  params.push(options.limit, options.offset);
  const result = await db.query<Row>(
    `SELECT * FROM ${table} ${whereSql}
     ORDER BY sort_order ASC, created_at ASC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params,
  );
  return { items: result.rows.map(shapeRow), total };
}

export async function getCollectionItem(
  db: Database,
  collection: CollectionKey,
  entityId: string,
): Promise<Record<string, unknown>> {
  const result = await db.query<Row>(`SELECT * FROM ${TABLES[collection]} WHERE id = $1`, [entityId]);
  const row = result.rows[0];
  if (!row) throw new NotFoundError("Item not found");
  return shapeRow(row);
}

export async function createCollectionItem(
  db: Database,
  collection: CollectionKey,
  payload: Record<string, unknown>,
  published: boolean,
): Promise<Record<string, unknown>> {
  const table = TABLES[collection];
  const fields = COLLECTION_FIELDS[collection];
  const values = payloadToValues(collection, payload);
  const columnsSql = fields.map((f) => f.column).join(", ");
  const valuesSql = fields.map((_, i) => `$${i + 1}`).join(", ");

  return db.withTransaction(async (tx) => {
    const result = await tx.query<Row>(
      `INSERT INTO ${table} (${columnsSql}, draft_data, is_published, published_at)
       VALUES (${valuesSql}, $${fields.length + 1}, $${fields.length + 2}, $${fields.length + 3})
       RETURNING *`,
      [...values, JSON.stringify(payload), published, published ? new Date() : null],
    );
    return shapeRow(result.rows[0]);
  });
}

/** Applies a validated payload to the live columns. */
async function applyToLive(
  tx: Transaction,
  collection: CollectionKey,
  entityId: string,
  payload: Record<string, unknown>,
): Promise<void> {
  const table = TABLES[collection];
  const fields = COLLECTION_FIELDS[collection];
  const values = payloadToValues(collection, payload);
  const sets = fields.map((f, i) => `${f.column} = $${i + 1}`).join(", ");
  await tx.query(`UPDATE ${table} SET ${sets} WHERE id = $${fields.length + 1}`, [...values, entityId]);
}

/**
 * Saves a validated payload as the new draft. When `publish` is true the
 * same payload is applied to the live columns in the same transaction.
 */
export async function saveCollectionDraft(
  db: Database,
  collection: CollectionKey,
  entityId: string,
  payload: Record<string, unknown>,
  publish: boolean,
): Promise<Record<string, unknown>> {
  const table = TABLES[collection];
  return db.withTransaction(async (tx) => {
    const existing = await tx.query<{ id: string }>(
      `SELECT id FROM ${table} WHERE id = $1 FOR UPDATE`,
      [entityId],
    );
    if (existing.rows.length === 0) throw new NotFoundError("Item not found");

    if (publish) {
      await applyToLive(tx, collection, entityId, payload);
    }
    const result = await tx.query<Row>(
      `UPDATE ${table}
       SET draft_data = $2,
           is_published = CASE WHEN $3 THEN true ELSE is_published END,
           published_at = CASE WHEN $3 AND NOT is_published THEN now() ELSE published_at END
       WHERE id = $1
       RETURNING *`,
      [entityId, JSON.stringify(payload), publish],
    );
    return shapeRow(result.rows[0]);
  });
}

/** Publishes the current draft (draft_data must exist). */
export async function publishCollectionItem(
  db: Database,
  collection: CollectionKey,
  entityId: string,
): Promise<Record<string, unknown>> {
  const table = TABLES[collection];
  return db.withTransaction(async (tx) => {
    const existing = await tx.query<{ draft_data: Record<string, unknown> | null }>(
      `SELECT draft_data FROM ${table} WHERE id = $1 FOR UPDATE`,
      [entityId],
    );
    const draft = existing.rows[0]?.draft_data;
    if (existing.rows.length === 0) throw new NotFoundError("Item not found");
    if (!draft) throw new NotFoundError("No draft has been saved for this item yet");

    await applyToLive(tx, collection, entityId, draft);

    const result = await tx.query<Row>(
      `UPDATE ${table}
       SET is_published = true,
           published_at = COALESCE(published_at, now()),
           draft_data = draft_data
       WHERE id = $1
       RETURNING *`,
      [entityId],
    );
    return shapeRow(result.rows[0]);
  });
}

export async function unpublishCollectionItem(
  db: Database,
  collection: CollectionKey,
  entityId: string,
): Promise<void> {
  const result = await db.query(
    `UPDATE ${TABLES[collection]} SET is_published = false WHERE id = $1`,
    [entityId],
  );
  if ((result.rowCount ?? 0) === 0) throw new NotFoundError("Item not found");
}

export async function deleteCollectionItem(
  db: Database,
  collection: CollectionKey,
  entityId: string,
): Promise<void> {
  const result = await db.query(`DELETE FROM ${TABLES[collection]} WHERE id = $1`, [entityId]);
  if ((result.rowCount ?? 0) === 0) throw new NotFoundError("Item not found");
}

export async function reorderCollection(
  db: Database,
  collection: CollectionKey,
  orderedIds: string[],
): Promise<void> {
  const table = TABLES[collection];
  await db.withTransaction(async (tx) => {
    for (const [index, entityId] of orderedIds.entries()) {
      await tx.query(`UPDATE ${table} SET sort_order = $2 WHERE id = $1`, [entityId, index]);
    }
  });
}

export async function getMediaUrl(db: Database, mediaId: string | null): Promise<string | null> {
  if (!mediaId) return null;
  const result = await db.query<{ url: string }>("SELECT url FROM media_assets WHERE id = $1", [mediaId]);
  return result.rows[0]?.url ?? null;
}

export interface PublicContentBundle {
  profile: Record<string, unknown> | null;
  contact: Record<string, unknown> | null;
  settings: Record<string, unknown> | null;
  career: Record<string, unknown>[];
  ventures: Record<string, unknown>[];
  achievements: Record<string, unknown>[];
  media: Record<string, unknown>[];
  generatedAt: string;
}

/** Public, published-only content bundle consumed by the React site. */
export async function getPublicBundle(db: Database): Promise<PublicContentBundle> {
  const [profile, contact, settings, career, ventures, achievements, media] = await Promise.all([
    db.query<{ data: Record<string, unknown> }>("SELECT data FROM profiles WHERE id = 1"),
    db.query<{ data: Record<string, unknown> }>("SELECT data FROM contact_info WHERE id = 1"),
    db.query<{ data: Record<string, unknown> }>("SELECT data FROM site_settings WHERE id = 1"),
    db.query<Row>(
      "SELECT id, period, role, organisation, summary, highlights, image_url, image_alt, sort_order FROM career_items WHERE is_published ORDER BY sort_order ASC, created_at ASC",
    ),
    db.query<Row>(
      "SELECT id, name, sector, role, description, website, image_url, image_alt, sort_order FROM ventures WHERE is_published ORDER BY sort_order ASC, created_at ASC",
    ),
    db.query<Row>(
      "SELECT id, title, organisation, period, category, description, image_url, image_alt, sort_order FROM achievements WHERE is_published ORDER BY sort_order ASC, created_at ASC",
    ),
    db.query<Row>(
      "SELECT id, title, outlet, date_label, category, description, url, image_url, image_alt, is_featured, sort_order FROM publications WHERE is_published ORDER BY is_featured DESC, sort_order ASC, created_at ASC",
    ),
  ]);

  const published = profile.rows[0]?.data;
  if (published) {
    const ids = [published.heroImageMediaId, published.portraitMediaId].filter(Boolean);
    if (ids.length) {
      const assets = await db.query<{ id: string; url: string }>(
        "SELECT id, url FROM media_assets WHERE id = ANY($1::uuid[])",
        [ids],
      );
      const urls = new Map(assets.rows.map(({ id, url }) => [id, url]));
      published.heroImageUrl = urls.get(String(published.heroImageMediaId)) ?? published.heroImageUrl;
      published.portraitUrl = urls.get(String(published.portraitMediaId)) ?? published.portraitUrl;
    }
  }

  return {
    profile: published ?? null,
    contact: contact.rows[0]?.data ?? null,
    settings: settings.rows[0]?.data ?? null,
    career: career.rows.map(shapeRow),
    ventures: ventures.rows.map(shapeRow),
    achievements: achievements.rows.map(shapeRow),
    media: media.rows.map(shapeRow),
    generatedAt: new Date().toISOString(),
  };
}
