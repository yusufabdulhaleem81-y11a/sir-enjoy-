import type { FastifyInstance } from "fastify";
import {
  countActiveSessions,
  hashPassword,
  revokeOtherSessions,
  verifyPassword,
} from "../auth.js";
import { logActivity } from "../activity.js";
import { accountInput, changePasswordInput } from "../validation.js";
import { UnauthorizedError, ValidationError } from "../errors.js";
import { cookieName } from "../config.js";
import type { ServerContext } from "../app.js";

/** Account and security settings for the signed-in administrator. */
export async function registerAdminAccountRoutes(app: FastifyInstance, ctx: ServerContext): Promise<void> {
  app.addHook("preHandler", async (request) => {
    if (request.url.startsWith("/api/v1/admin/account")) {
      request.seAdmin = await ctx.requireAdmin(request);
      if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method)) {
        ctx.assertAdminOrigin(request);
      }
    }
  });

  app.get("/api/v1/admin/account", async (request) => {
    const admin = request.seAdmin!;
    const result = await ctx.db.query(
      "SELECT email, display_name, role, last_login_at, created_at FROM admin_users WHERE id = $1",
      [admin.id],
    );
    const row = result.rows[0] as
      | { email: string; display_name: string; role: string; last_login_at: string | null; created_at: string }
      | undefined;
    return {
      account: {
        id: admin.id,
        email: row?.email ?? admin.email,
        displayName: row?.display_name ?? admin.displayName,
        role: row?.role ?? admin.role,
        lastLoginAt: row?.last_login_at ?? null,
        createdAt: row?.created_at ?? null,
        activeSessions: await countActiveSessions(ctx.db, admin.id),
      },
    };
  });

  app.put("/api/v1/admin/account", async (request) => {
    const admin = request.seAdmin!;
    const body = accountInput.safeParse(request.body ?? {});
    if (!body.success) throw body.error;
    await ctx.db.query("UPDATE admin_users SET display_name = $2 WHERE id = $1", [
      admin.id,
      body.data.displayName.trim(),
    ]);
    await logActivity(ctx.db, {
      adminId: admin.id,
      action: "account_update",
      entityType: "admin_user",
      entityId: admin.id,
      summary: `${body.data.displayName} updated the account profile`,
      ipAddress: request.ip,
    });
    return { ok: true };
  });

  app.put("/api/v1/admin/account/password", async (request) => {
    const admin = request.seAdmin!;
    const body = changePasswordInput.safeParse(request.body ?? {});
    if (!body.success) throw body.error;

    const result = await ctx.db.query<{ password_hash: string }>(
      "SELECT password_hash FROM admin_users WHERE id = $1",
      [admin.id],
    );
    const ok = await verifyPassword(body.data.currentPassword, result.rows[0]?.password_hash ?? "");
    if (!ok) {
      throw new UnauthorizedError("Current password is incorrect");
    }

    const hash = await hashPassword(body.data.newPassword, ctx.config.passwordCost);
    await ctx.db.query("UPDATE admin_users SET password_hash = $2 WHERE id = $1", [admin.id, hash]);
    const token = request.cookies[cookieName];
    const revoked = token ? await revokeOtherSessions(ctx.db, admin.id, token) : 0;

    await logActivity(ctx.db, {
      adminId: admin.id,
      action: "password_change",
      entityType: "admin_user",
      entityId: admin.id,
      summary: `${admin.displayName} changed the account password (${revoked} other session(s) revoked)`,
      ipAddress: request.ip,
    });
    return { ok: true, revokedSessions: revoked };
  });

  app.post("/api/v1/admin/account/sessions/revoke-others", async (request) => {
    const admin = request.seAdmin!;
    const token = request.cookies[cookieName];
    if (!token) throw new UnauthorizedError();
    const revoked = await revokeOtherSessions(ctx.db, admin.id, token);
    await logActivity(ctx.db, {
      adminId: admin.id,
      action: "sessions_revoke",
      entityType: "admin_user",
      entityId: admin.id,
      summary: `${admin.displayName} signed out of ${revoked} other session(s)`,
      ipAddress: request.ip,
    });
    return { ok: true, revokedSessions: revoked };
  });
}

export { ValidationError };
