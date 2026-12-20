import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import type { FastifyReply } from "fastify";
import type { AppConfig } from "./config.js";
import { cookieName } from "./config.js";
import type { Database } from "./db.js";
import { UnauthorizedError } from "./errors.js";

/**
 * Authentication: bcrypt password hashing, opaque server-side sessions.
 *
 * - The cookie carries a raw random token; the database stores only its
 *   SHA-256 hash, so a database leak cannot be replayed as sessions.
 * - Sliding idle expiry (SESSION_IDLE_DAYS) + hard absolute expiry.
 * - Brute-force lockout per account (LOGIN_MAX_ATTEMPTS / LOGIN_LOCK_MINUTES).
 */

export interface AdminIdentity {
  id: string;
  email: string;
  displayName: string;
  role: "owner" | "editor";
}

interface AdminRow {
  id: string;
  email: string;
  display_name: string;
  role: "owner" | "editor";
  password_hash: string;
  is_active: boolean;
  failed_login_attempts: number;
  locked_until: Date | null;
}

export function hashPassword(password: string, cost: number): Promise<string> {
  return bcrypt.hash(password, cost);
}

export function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

function sessionToken(): { raw: string; hash: string } {
  const raw = crypto.randomBytes(32).toString("base64url");
  const hash = crypto.createHash("sha256").update(raw).digest("hex");
  return { raw, hash };
}

function tokenHash(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

export function createPasswordResetToken(): { raw: string; hash: string } {
  const raw = crypto.randomBytes(32).toString("base64url");
  return { raw, hash: tokenHash(raw) };
}

export function hashPasswordResetToken(raw: string): string {
  return tokenHash(raw);
}

const DAY_MS = 86_400_000;

export function setSessionCookie(reply: FastifyReply, config: AppConfig, raw: string, absoluteExpiresAt: Date): void {
  const maxAgeSeconds = Math.ceil((absoluteExpiresAt.getTime() - Date.now()) / 1000);
  void reply.setCookie(cookieName, raw, {
    httpOnly: true,
    secure: config.cookie.secure,
    sameSite: config.cookie.sameSite,
    path: "/",
    maxAge: maxAgeSeconds,
  });
}

export function clearSessionCookie(reply: FastifyReply, config: AppConfig): void {
  void reply.setCookie(cookieName, "", {
    httpOnly: true,
    secure: config.cookie.secure,
    sameSite: config.cookie.sameSite,
    path: "/",
    maxAge: 0,
  });
}

/** Creates a session row + sets the cookie. Returns identity for logging. */
export async function login(
  db: Database,
  config: AppConfig,
  reply: FastifyReply,
  email: string,
  password: string,
  meta: { ip?: string | null; userAgent?: string | null },
): Promise<AdminIdentity> {
  const result = await db.query<AdminRow>(
    `SELECT id, email, display_name, role, password_hash, is_active,
            failed_login_attempts, locked_until
     FROM admin_users
     WHERE email = $1`,
    [email.toLowerCase()],
  );
  const admin = result.rows[0];

  const invalid = new UnauthorizedError("Invalid email or password");

  if (!admin || !admin.is_active) {
    // Burn comparable time so missing accounts are not distinguishable.
    await verifyPassword(password, "$2b$12$h5YNzr90UBE5WGOmSKX8bOOgEB5wKyDmlMVbbgfFgJLWwQZtU8bA6");
    throw invalid;
  }

  if (admin.locked_until && admin.locked_until.getTime() > Date.now()) {
    throw new UnauthorizedError(
      "Too many failed attempts. Try again in a few minutes or use Forgot password to reset your password.",
    );
  }

  const ok = await verifyPassword(password, admin.password_hash);
  if (!ok) {
    await db.query(
      `UPDATE admin_users
       SET failed_login_attempts = failed_login_attempts + 1,
           locked_until = CASE
             WHEN failed_login_attempts + 1 >= $2 THEN now() + ($3 || ' minutes')::interval
             ELSE locked_until
           END
       WHERE id = $1`,
      [admin.id, config.login.maxAttempts, String(config.login.lockMinutes)],
    );
    throw invalid;
  }

  await db.query("UPDATE admin_users SET failed_login_attempts = 0, locked_until = NULL, last_login_at = now() WHERE id = $1", [
    admin.id,
  ]);

  const { raw, hash } = sessionToken();
  const idleExpires = new Date(Date.now() + config.session.idleDays * DAY_MS);
  const absoluteExpires = new Date(Date.now() + config.session.absoluteDays * DAY_MS);
  const effectiveExpiry = absoluteExpires < idleExpires ? absoluteExpires : idleExpires;

  await db.query(
    `INSERT INTO admin_sessions (admin_id, token_hash, expires_at, absolute_expires_at, user_agent, ip_address)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [admin.id, hash, effectiveExpiry, absoluteExpires, meta.userAgent ?? null, meta.ip ?? null],
  );

  setSessionCookie(reply, config, raw, absoluteExpires);

  return { id: admin.id, email: admin.email, displayName: admin.display_name, role: admin.role };
}

export async function logout(db: Database, config: AppConfig, reply: FastifyReply, rawToken: string | undefined): Promise<void> {
  if (rawToken) {
    await db.query("UPDATE admin_sessions SET revoked_at = now() WHERE token_hash = $1 AND revoked_at IS NULL", [
      tokenHash(rawToken),
    ]);
  }
  clearSessionCookie(reply, config);
}

/**
 * Resolves the authenticated admin for a request, sliding the idle expiry
 * forward on each successful check. Throws UnauthorizedError when absent,
 * expired, or revoked.
 */
export async function requireAdmin(db: Database, config: AppConfig, rawToken: string | undefined): Promise<AdminIdentity> {
  if (!rawToken) throw new UnauthorizedError();

  const result = await db.query<{
    id: string;
    email: string;
    display_name: string;
    role: "owner" | "editor";
    expires_at: Date;
    absolute_expires_at: Date;
    revoked_at: Date | null;
  }>(
    `SELECT au.id, au.email, au.display_name, au.role,
            s.expires_at, s.absolute_expires_at, s.revoked_at
     FROM admin_sessions s
     JOIN admin_users au ON au.id = s.admin_id
     WHERE s.token_hash = $1 AND au.is_active`,
    [tokenHash(rawToken)],
  );
  const row = result.rows[0];
  const now = Date.now();

  if (
    !row ||
    row.revoked_at !== null ||
    row.expires_at.getTime() < now ||
    row.absolute_expires_at.getTime() < now
  ) {
    throw new UnauthorizedError();
  }

  const newExpiry = new Date(now + config.session.idleDays * DAY_MS);
  if (newExpiry > row.expires_at && newExpiry < row.absolute_expires_at) {
    await db.query("UPDATE admin_sessions SET expires_at = $2, last_seen_at = now() WHERE token_hash = $1", [
      tokenHash(rawToken),
      newExpiry,
    ]);
  } else {
    await db.query("UPDATE admin_sessions SET last_seen_at = now() WHERE token_hash = $1", [tokenHash(rawToken)]);
  }

  return { id: row.id, email: row.email, displayName: row.display_name, role: row.role };
}

export async function countActiveSessions(db: Database, adminId: string): Promise<number> {
  const result = await db.query<{ count: string }>(
    "SELECT count(*)::text AS count FROM admin_sessions WHERE admin_id = $1 AND revoked_at IS NULL AND expires_at > now() AND absolute_expires_at > now()",
    [adminId],
  );
  return Number(result.rows[0]?.count ?? 0);
}

export async function revokeOtherSessions(db: Database, adminId: string, keepTokenHash: string): Promise<number> {
  const result = await db.query<{ id: string }>(
    "UPDATE admin_sessions SET revoked_at = now() WHERE admin_id = $1 AND token_hash <> $2 AND revoked_at IS NULL RETURNING id",
    [adminId, tokenHash(keepTokenHash)],
  );
  return result.rowCount ?? 0;
}
