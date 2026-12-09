import type { Database } from "./db.js";
import { NotFoundError } from "./errors.js";
import type { EnquiryStatus } from "./validation.js";

/**
 * Enquiries — private correspondence. Records are never exposed through any
 * public route; every read path here is only reachable behind admin auth.
 */

type Row = Record<string, unknown>;

function shape(row: Row): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    out[key.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase())] = value;
  }
  return out;
}

export interface CreateEnquiryInput {
  fullName: string;
  email: string;
  organisation?: string | null;
  website?: string | null;
  enquiryType: string;
  subject: string;
  message: string;
  ip?: string | null;
  userAgent?: string | null;
}

export async function createEnquiry(db: Database, input: CreateEnquiryInput): Promise<Record<string, unknown>> {
  const result = await db.query<Row>(
    `INSERT INTO enquiries
       (full_name, email, organisation, website, enquiry_type, subject, message, ip_address, user_agent)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING id, created_at, status`,
    [
      input.fullName.trim(),
      input.email.trim().toLowerCase(),
      input.organisation?.trim() || null,
      input.website || null,
      input.enquiryType.trim(),
      input.subject.trim(),
      input.message.trim(),
      input.ip ?? null,
      input.userAgent ?? null,
    ],
  );
  return shape(result.rows[0]);
}

export interface EnquiryListOptions {
  q?: string;
  status?: "all" | EnquiryStatus;
  read?: "all" | "read" | "unread";
  limit: number;
  offset: number;
}

export async function listEnquiries(
  db: Database,
  options: EnquiryListOptions,
): Promise<{ items: Record<string, unknown>[]; total: number; unread: number }> {
  const params: unknown[] = [];
  const where: string[] = [];

  if (options.status !== "all") {
    params.push(options.status);
    where.push(`status = $${params.length}`);
  }
  if (options.read === "read") where.push("read_at IS NOT NULL");
  if (options.read === "unread") where.push("read_at IS NULL");

  if (options.q) {
    params.push(`%${options.q}%`);
    where.push(
      `(full_name ILIKE $${params.length} OR email ILIKE $${params.length} OR subject ILIKE $${params.length} OR organisation ILIKE $${params.length})`,
    );
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";
  const totalResult = await db.query<{ count: string }>(
    `SELECT count(*)::text AS count FROM enquiries ${whereSql}`,
    params,
  );
  const unreadResult = await db.query<{ count: string }>(
    "SELECT count(*)::text AS count FROM enquiries WHERE read_at IS NULL AND status <> 'archived'",
  );

  params.push(options.limit, options.offset);
  const result = await db.query<Row>(
    `SELECT id, full_name, email, organisation, enquiry_type, subject, message,
            status, read_at, created_at, updated_at
     FROM enquiries ${whereSql}
     ORDER BY created_at DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params,
  );

  return {
    items: result.rows.map(shape),
    total: Number(totalResult.rows[0]?.count ?? 0),
    unread: Number(unreadResult.rows[0]?.count ?? 0),
  };
}

export async function getEnquiry(
  db: Database,
  enquiryId: string,
): Promise<Record<string, unknown>> {
  const result = await db.query<Row>("SELECT * FROM enquiries WHERE id = $1", [enquiryId]);
  const row = result.rows[0];
  if (!row) throw new NotFoundError("Enquiry not found");

  const notes = await db.query<Row>(
    `SELECT n.id, n.body, n.created_at, n.admin_id, au.display_name AS admin_name
     FROM enquiry_notes n
     LEFT JOIN admin_users au ON au.id = n.admin_id
     WHERE n.enquiry_id = $1
     ORDER BY n.created_at ASC`,
    [enquiryId],
  );

  return { ...shape(row), notes: notes.rows.map(shape) };
}

export async function setEnquiryStatus(db: Database, enquiryId: string, status: EnquiryStatus): Promise<Record<string, unknown>> {
  const result = await db.query<Row>(
    `UPDATE enquiries SET status = $2,
       read_at = CASE WHEN $2 <> 'new' AND read_at IS NULL THEN now() ELSE read_at END
     WHERE id = $1 RETURNING *`,
    [enquiryId, status],
  );
  if (result.rows.length === 0) throw new NotFoundError("Enquiry not found");
  return shape(result.rows[0]);
}

export async function setEnquiryRead(db: Database, enquiryId: string, read: boolean): Promise<Record<string, unknown>> {
  const result = await db.query<Row>(
    `UPDATE enquiries SET read_at = CASE WHEN $2 THEN COALESCE(read_at, now()) ELSE NULL END
     WHERE id = $1 RETURNING *`,
    [enquiryId, read],
  );
  if (result.rows.length === 0) throw new NotFoundError("Enquiry not found");
  return shape(result.rows[0]);
}

export async function addEnquiryNote(
  db: Database,
  enquiryId: string,
  adminId: string,
  body: string,
): Promise<Record<string, unknown>> {
  const exists = await db.query<{ id: string }>("SELECT id FROM enquiries WHERE id = $1", [enquiryId]);
  if (exists.rows.length === 0) throw new NotFoundError("Enquiry not found");
  const result = await db.query<Row>(
    `INSERT INTO enquiry_notes (enquiry_id, admin_id, body)
     VALUES ($1, $2, $3)
     RETURNING id, enquiry_id, body, created_at, admin_id`,
    [enquiryId, adminId, body.trim()],
  );
  return shape(result.rows[0]);
}

export async function deleteEnquiry(db: Database, enquiryId: string): Promise<void> {
  const result = await db.query("DELETE FROM enquiries WHERE id = $1", [enquiryId]);
  if ((result.rowCount ?? 0) === 0) throw new NotFoundError("Enquiry not found");
}

export interface OverviewCounts {
  unreadEnquiries: number;
  newEnquiries7d: number;
  totalEnquiries: number;
  publishedItems: number;
  draftItems: number;
  mediaAssets: number;
  lastActivityAt: string | null;
}

export async function getOverviewCounts(db: Database): Promise<OverviewCounts> {
  const result = await db.query<Row>(`
    SELECT
      (SELECT count(*)::text FROM enquiries WHERE read_at IS NULL AND status <> 'archived') AS unread_enquiries,
      (SELECT count(*)::text FROM enquiries WHERE created_at > now() - interval '7 days') AS new_enquiries_7d,
      (SELECT count(*)::text FROM enquiries) AS total_enquiries,
      (
        (SELECT count(*) FROM career_items WHERE is_published) +
        (SELECT count(*) FROM ventures WHERE is_published) +
        (SELECT count(*) FROM achievements WHERE is_published) +
        (SELECT count(*) FROM publications WHERE is_published)
      )::text AS published_items,
      (
        (SELECT count(*) FROM career_items WHERE is_published = false) +
        (SELECT count(*) FROM ventures WHERE is_published = false) +
        (SELECT count(*) FROM achievements WHERE is_published = false) +
        (SELECT count(*) FROM publications WHERE is_published = false)
      )::text AS draft_items,
      (SELECT count(*)::text FROM media_assets) AS media_assets,
      (SELECT max(created_at)::text FROM activity_logs) AS last_activity_at
  `);
  const row = result.rows[0];
  return {
    unreadEnquiries: Number(row.unread_enquiries ?? 0),
    newEnquiries7d: Number(row.new_enquiries_7d ?? 0),
    totalEnquiries: Number(row.total_enquiries ?? 0),
    publishedItems: Number(row.published_items ?? 0),
    draftItems: Number(row.draft_items ?? 0),
    mediaAssets: Number(row.media_assets ?? 0),
    lastActivityAt: (row.last_activity_at as string | null) ?? null,
  };
}

export async function listActivity(db: Database, limit: number): Promise<Record<string, unknown>[]> {
  const result = await db.query<Row>(
    `SELECT a.id, a.action, a.entity_type, a.entity_id, a.summary, a.created_at, a.ip_address,
            au.display_name AS admin_name
     FROM activity_logs a
     LEFT JOIN admin_users au ON au.id = a.admin_id
     ORDER BY a.created_at DESC
     LIMIT $1`,
    [limit],
  );
  return result.rows.map(shape);
}
