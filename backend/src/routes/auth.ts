import type { FastifyInstance } from "fastify";
import { createPasswordResetToken, hashPassword, hashPasswordResetToken, login, logout } from "../auth.js";
import { logActivity } from "../activity.js";
import { sendPasswordResetEmail } from "../email.js";
import { ServiceUnavailableError, ValidationError } from "../errors.js";
import { forgotPasswordInput, loginInput, resetPasswordInput } from "../validation.js";
import type { ServerContext } from "../app.js";

/**
 * Authentication endpoints. The session cookie is HttpOnly + Secure +
 * SameSite; the client never sees the token. Login attempts are strictly
 * rate limited and accounts lock after repeated failures.
 */
export async function registerAuthRoutes(app: FastifyInstance, ctx: ServerContext): Promise<void> {
  app.post(
    "/api/v1/auth/forgot-password",
    { config: { rateLimit: { max: 3, timeWindow: "15 minutes" } } as never },
    async (request) => {
      const body = forgotPasswordInput.safeParse(request.body ?? {});
      if (!body.success) throw new ValidationError("Enter a valid email address");
      if (!ctx.config.smtp) {
        throw new ServiceUnavailableError("Password reset email is not configured on the server.");
      }
      const baseUrl = ctx.config.frontendUrl ?? ctx.config.corsOrigins[0];
      if (!baseUrl) throw new ServiceUnavailableError("The administrator website URL is not configured.");

      const adminResult = await ctx.db.query<{ id: string }>(
        "SELECT id FROM admin_users WHERE email = $1 AND is_active = true",
        [body.data.email],
      );
      const admin = adminResult.rows[0];
      if (admin) {
        await ctx.db.query(
          "DELETE FROM admin_password_reset_tokens WHERE expires_at < now() OR consumed_at < now() - interval '1 day'",
        );
        const token = createPasswordResetToken();
        await ctx.db.query(
          `UPDATE admin_password_reset_tokens
           SET consumed_at = now()
           WHERE admin_id = $1 AND consumed_at IS NULL`,
          [admin.id],
        );
        await ctx.db.query(
          `INSERT INTO admin_password_reset_tokens (token_hash, admin_id, expires_at)
           VALUES ($1, $2, now() + interval '30 minutes')`,
          [token.hash, admin.id],
        );

        const resetUrl = new URL("/admin", baseUrl);
        resetUrl.hash = new URLSearchParams({ reset: token.raw }).toString();

        try {
          await sendPasswordResetEmail(ctx.config, body.data.email, resetUrl.toString());
        } catch (error) {
          request.log.error({ err: error, adminId: admin.id }, "Password reset email could not be sent");
          await ctx.db.query(
            "UPDATE admin_password_reset_tokens SET consumed_at = now() WHERE token_hash = $1",
            [token.hash],
          );
        }
      }

      return {
        accepted: true,
        message: "If an active administrator account matches that email, a reset link will be sent.",
      };
    },
  );

  app.post(
    "/api/v1/auth/reset-password",
    { config: { rateLimit: { max: 5, timeWindow: "15 minutes" } } as never },
    async (request) => {
      const body = resetPasswordInput.safeParse(request.body ?? {});
      if (!body.success) throw new ValidationError("Enter a valid reset link and a strong new password");

      const reset = await ctx.db.withTransaction(async (tx) => {
        const result = await tx.query<{ admin_id: string }>(
          `SELECT token.admin_id
           FROM admin_password_reset_tokens token
           JOIN admin_users admin ON admin.id = token.admin_id AND admin.is_active = true
           WHERE token.token_hash = $1
             AND token.consumed_at IS NULL
             AND token.expires_at > now()
           FOR UPDATE OF token`,
          [hashPasswordResetToken(body.data.token)],
        );
        const row = result.rows[0];
        if (!row) return null;

        const passwordHash = await hashPassword(body.data.newPassword, ctx.config.passwordCost);
        await tx.query("UPDATE admin_users SET password_hash = $2, failed_login_attempts = 0, locked_until = NULL WHERE id = $1", [
          row.admin_id,
          passwordHash,
        ]);
        await tx.query("UPDATE admin_sessions SET revoked_at = now() WHERE admin_id = $1 AND revoked_at IS NULL", [
          row.admin_id,
        ]);
        await tx.query(
          "UPDATE admin_password_reset_tokens SET consumed_at = now() WHERE admin_id = $1 AND consumed_at IS NULL",
          [row.admin_id],
        );
        await tx.query(
          `INSERT INTO activity_logs (admin_id, action, entity_type, entity_id, summary, ip_address)
           VALUES ($1::uuid, 'password_reset', 'admin_user', $1::uuid::text, 'Administrator password reset', $2)`,
          [row.admin_id, request.ip],
        );
        return row.admin_id;
      });

      if (!reset) {
        throw new ValidationError("This reset link is invalid or expired. Request a new one.");
      }
      return { ok: true };
    },
  );

  app.post(
    "/api/v1/auth/login",
    { config: { rateLimit: { max: ctx.config.rateLimit.loginMax, timeWindow: "10 minutes" } } as never },
    async (request, reply) => {
      const body = loginInput.safeParse(request.body ?? {});
      if (!body.success) {
        throw new ValidationError("Enter a valid email address and password");
      }
      let identity;
      try {
        identity = await login(ctx.db, ctx.config, reply, body.data.email, body.data.password, {
          ip: request.ip,
          userAgent: request.headers["user-agent"]?.slice(0, 300) ?? null,
        });
      } catch (error) {
        request.log.error({ err: error }, "Admin login failed");
        throw error;
      }
      await logActivity(ctx.db, {
        adminId: identity.id,
        action: "login",
        entityType: "admin_user",
        entityId: identity.id,
        summary: `${identity.displayName} signed in`,
        ipAddress: request.ip,
      });
      return { admin: identity };
    },
  );

  app.post("/api/v1/auth/logout", async (request, reply) => {
    ctx.assertAdminOrigin(request);
    const token = request.cookies["se_admin_session"];
    await logout(ctx.db, ctx.config, reply, token);
    return { ok: true };
  });

  app.get("/api/v1/auth/me", async (request) => {
    const admin = await ctx.requireAdmin(request);
    return { admin };
  });
}
