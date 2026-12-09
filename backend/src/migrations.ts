import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { Database } from "./db.js";

/**
 * Forward-only SQL migration runner.
 *
 * Each .sql file in the migrations directory runs at most once, inside a
 * transaction, tracked in schema_migrations ordered by filename.
 */
export async function runMigrations(db: Database, migrationsDir: string): Promise<string[]> {
  await db.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename   text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )
  `);

  const applied = new Set(
    (
      await db.query<{ filename: string }>("SELECT filename FROM schema_migrations")
    ).rows.map((row) => row.filename),
  );

  const files = (await readdir(migrationsDir))
    .filter((file) => file.endsWith(".sql"))
    .sort();

  const executed: string[] = [];
  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = await readFile(path.join(migrationsDir, file), "utf8");
    await db.withTransaction(async (tx) => {
      await tx.query(sql);
      await tx.query("INSERT INTO schema_migrations (filename) VALUES ($1)", [file]);
    });
    executed.push(file);
  }
  return executed;
}
