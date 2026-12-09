import type { Database } from "./db.js";

export interface ActivityInput {
  adminId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
  metadata?: Record<string, unknown> | null;
  ipAddress?: string | null;
}

/**
 * Activity history — fire-and-forget; a logging failure must never break the
 * user-facing request.
 */
export async function logActivity(db: Database, entry: ActivityInput): Promise<void> {
  try {
    await db.query(
      `INSERT INTO activity_logs (admin_id, action, entity_type, entity_id, summary, metadata, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        entry.adminId ?? null,
        entry.action,
        entry.entityType,
        entry.entityId ?? null,
        entry.summary,
        entry.metadata ? JSON.stringify(entry.metadata) : null,
        entry.ipAddress ?? null,
      ],
    );
  } catch (error) {
    console.error("[activity] failed to record:", error instanceof Error ? error.message : error);
  }
}
