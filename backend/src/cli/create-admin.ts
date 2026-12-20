import readline from "node:readline/promises";
import { stdin, stdout } from "node:process";
import bcrypt from "bcryptjs";
import { loadConfig } from "../config.js";
import { createDatabase } from "../db.js";
import { runMigrations } from "../migrations.js";

/**
 * `npm run admin:create -- --email you@example.com [--name "Sir Enjoy"]`
 *
 * Safe initial-admin procedure: interactive when a TTY is available, or
 * ADMIN_INITIAL_PASSWORD for one-off automated provisioning. The password is never echoed;
 * only its bcrypt hash is stored. If the email already exists, the account
 * is left untouched (the tool aborts — use password change in the dashboard).
 */
async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const flag = (name: string): string | undefined => {
    const index = args.indexOf(`--${name}`);
    return index >= 0 ? args[index + 1] : undefined;
  };

  const config = loadConfig();
  const db = createDatabase(config);

  try {
    await runMigrations(db, config.migrationsDir);

    let email = flag("email");
    let displayName = flag("name");
    let password = process.env.ADMIN_INITIAL_PASSWORD;
    const interactive = process.stdin.isTTY === true;

    if (interactive) {
      const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
      if (!email) email = (await rl.question("Admin email: ")).trim().toLowerCase();
      if (!displayName) displayName = (await rl.question("Display name: ")).trim();
      rl.close();
      if (!password) password = await readHiddenPassword("Password (min 10 chars, letters + numbers): ");
    }

    if (!email) throw new Error("Email is required (use --email or run interactively)");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error(`"${email}" is not a valid email address`);
    if (!displayName) displayName = "Site Owner";
    if (!password) throw new Error("Password is required (enter it at the hidden interactive prompt or set ADMIN_INITIAL_PASSWORD for one-off provisioning)");
    if (password.length < 10 || !/[a-z]/i.test(password) || !/[0-9]/.test(password)) {
      throw new Error("Password must be at least 10 characters and include letters and numbers");
    }

    const existing = await db.query("SELECT id FROM admin_users WHERE email = $1", [email.toLowerCase()]);
    if (existing.rowCount && existing.rowCount > 0) {
      console.error(`An admin with email ${email} already exists. Sign in and change the password in the dashboard.`);
      process.exit(1);
    }

    const hash = await bcrypt.hash(password, Math.max(config.passwordCost, 10));
    const result = await db.query<{ id: string; email: string }>(
      `INSERT INTO admin_users (email, display_name, password_hash, role)
       VALUES ($1, $2, $3, 'owner')
       RETURNING id, email`,
      [email.toLowerCase(), displayName, hash],
    );

    await db.query(
      `INSERT INTO activity_logs (admin_id, action, entity_type, entity_id, summary)
       VALUES ($1, 'admin_created', 'admin_user', $2, $3)`,
      [result.rows[0].id, result.rows[0].id, `Admin account created for ${email}`],
    );

    console.log(`Admin created: ${result.rows[0].email} (id: ${result.rows[0].id})`);
    console.log("Keep the password safe — it is not stored in plaintext anywhere.");
  } finally {
    await db.close();
  }
}

function readHiddenPassword(prompt: string): Promise<string> {
  if (!stdin.isTTY) {
    return Promise.reject(new Error("Hidden password entry requires a TTY; use ADMIN_INITIAL_PASSWORD for one-off provisioning"));
  }
  return new Promise((resolve, reject) => {
    let value = "";
    const wasRaw = stdin.isRaw;
    const finish = (error?: Error) => {
      stdin.off("data", onData);
      stdin.setRawMode(wasRaw ?? false);
      stdout.write("\n");
      if (error) reject(error);
      else resolve(value);
    };
    const onData = (chunk: Buffer | string) => {
      for (const character of chunk.toString("utf8")) {
        if (character === "\u0003") {
          finish(new Error("Password entry cancelled"));
          return;
        }
        if (character === "\r" || character === "\n") {
          finish();
          return;
        }
        if (character === "\u007f" || character === "\b") {
          value = value.slice(0, -1);
        } else if (character >= " ") {
          value += character;
        }
      }
    };
    stdout.write(prompt);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on("data", onData);
  });
}

main().catch((error) => {
  console.error("Admin creation failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
