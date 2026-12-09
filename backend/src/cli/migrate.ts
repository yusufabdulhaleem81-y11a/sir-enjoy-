import { loadConfig } from "../config.js";
import { createDatabase } from "../db.js";
import { runMigrations } from "../migrations.js";

/** `npm run migrate` — applies pending SQL migrations, then exits. */
async function main(): Promise<void> {
  const config = loadConfig();
  const db = createDatabase(config);
  try {
    const applied = await runMigrations(db, config.migrationsDir);
    if (applied.length === 0) {
      console.log("No pending migrations — database schema is up to date.");
    } else {
      for (const file of applied) console.log(`Applied: ${file}`);
      console.log(`Done. ${applied.length} migration(s) applied.`);
    }
  } finally {
    await db.close();
  }
}

main().catch((error) => {
  console.error("Migration failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
