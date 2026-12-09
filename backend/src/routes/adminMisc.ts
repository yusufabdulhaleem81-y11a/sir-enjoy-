import type { FastifyInstance } from "fastify";
import { getOverviewCounts, listActivity } from "../enquiries.js";
import type { ServerContext } from "../app.js";

/** Dashboard overview + activity history (admin-only). */
export async function registerAdminMiscRoutes(app: FastifyInstance, ctx: ServerContext): Promise<void> {
  app.addHook("preHandler", async (request) => {
    if (
      request.url.startsWith("/api/v1/admin/overview") ||
      request.url.startsWith("/api/v1/admin/activity")
    ) {
      request.seAdmin = await ctx.requireAdmin(request);
    }
  });

  app.get("/api/v1/admin/overview", async () => {
    return { counts: await getOverviewCounts(ctx.db) };
  });

  app.get("/api/v1/admin/activity", async (request) => {
    const query = request.query as { limit?: string } | undefined;
    const limit = Math.min(Math.max(Number(query?.limit ?? 25) || 25, 1), 100);
    return { items: await listActivity(ctx.db, limit) };
  });
}
