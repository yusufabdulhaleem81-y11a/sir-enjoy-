import type { FastifyInstance } from "fastify";
import { login, logout } from "../auth.js";
import { logActivity } from "../activity.js";
import { loginInput } from "../validation.js";
import { ValidationError } from "../errors.js";
import type { ServerContext } from "../app.js";

/**
 * Authentication endpoints. The session cookie is HttpOnly + Secure +
 * SameSite; the client never sees the token. Login attempts are strictly
 * rate limited and accounts lock after repeated failures.
 */
export async function registerAuthRoutes(app: FastifyInstance, ctx: ServerContext): Promise<void> {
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
