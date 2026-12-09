import type { FastifyInstance } from "fastify";
import {
  discardSingleDraft,
  getSettings,
  getSingle,
  publishSingle,
  saveSettings,
  saveSingleDraft,
  type SingleKind,
} from "../singles.js";
import { getMediaUrl } from "../content.js";
import { logActivity } from "../activity.js";
import { contactInput, profileInput, siteSettingsInput } from "../validation.js";
import { NotFoundError, ValidationError } from "../errors.js";
import type { ServerContext } from "../app.js";

function parseKind(value: string): SingleKind {
  if (value === "profile" || value === "contact") return value;
  throw new NotFoundError("Unknown content record");
}

export async function registerAdminSingleRoutes(app: FastifyInstance, ctx: ServerContext): Promise<void> {
  app.addHook("preHandler", async (request) => {
    const url = request.url.split("?", 1)[0];
    if (url.startsWith("/api/v1/admin/site") || url === "/api/v1/admin/settings") {
      request.seAdmin = await ctx.requireAdmin(request);
      if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method)) {
        ctx.assertAdminOrigin(request);
      }
    }
  });

  app.get("/api/v1/admin/site/:kind", async (request) => {
    const kind = parseKind((request.params as { kind: string }).kind);
    const record = await getSingle(ctx.db, kind, true);
    return { record };
  });

  app.put("/api/v1/admin/site/:kind", async (request) => {
    const kind = parseKind((request.params as { kind: string }).kind);
    const body = request.body as { data?: unknown; publish?: boolean } | undefined;
    const schema = kind === "profile" ? profileInput : contactInput;
    const parsed = schema.safeParse(body?.data ?? {});
    if (!parsed.success) throw parsed.error;
    const data = parsed.data as unknown as Record<string, unknown>;
    if (kind === "profile") {
      const heroImageUrl = await getMediaUrl(ctx.db, String(data.heroImageMediaId || "") || null);
      const portraitUrl = await getMediaUrl(ctx.db, String(data.portraitMediaId || "") || null);
      if (data.heroImageMediaId) data.heroImageUrl = heroImageUrl;
      if (data.portraitMediaId) data.portraitUrl = portraitUrl;
    }
    const publish = body?.publish === true;
    const record = await saveSingleDraft(ctx.db, kind, data, publish);
    await logActivity(ctx.db, {
      adminId: request.seAdmin?.id,
      action: publish ? "site_update_published" : "site_update_draft",
      entityType: kind,
      summary: `${request.seAdmin?.displayName ?? "Admin"} updated ${kind}${publish ? " and published" : " (draft saved)"}`,
      ipAddress: request.ip,
    });
    return { record };
  });

  app.post("/api/v1/admin/site/:kind/publish", async (request) => {
    const kind = parseKind((request.params as { kind: string }).kind);
    const record = await publishSingle(ctx.db, kind);
    await logActivity(ctx.db, {
      adminId: request.seAdmin?.id,
      action: "site_publish",
      entityType: kind,
      summary: `${request.seAdmin?.displayName ?? "Admin"} published the ${kind}`,
      ipAddress: request.ip,
    });
    return { record };
  });

  app.delete("/api/v1/admin/site/:kind/draft", async (request) => {
    const kind = parseKind((request.params as { kind: string }).kind);
    await discardSingleDraft(ctx.db, kind);
    await logActivity(ctx.db, {
      adminId: request.seAdmin?.id,
      action: "site_draft_discard",
      entityType: kind,
      summary: `${request.seAdmin?.displayName ?? "Admin"} discarded the ${kind} draft`,
      ipAddress: request.ip,
    });
    return { ok: true };
  });

  app.get("/api/v1/admin/settings", async () => {
    return { settings: await getSettings(ctx.db) };
  });

  app.put("/api/v1/admin/settings", async (request) => {
    const parsed = siteSettingsInput.safeParse(request.body ?? {});
    if (!parsed.success) throw parsed.error;
    const settings = await saveSettings(ctx.db, parsed.data as unknown as Record<string, unknown>);
    await logActivity(ctx.db, {
      adminId: request.seAdmin?.id,
      action: "settings_update",
      entityType: "site_settings",
      summary: `${request.seAdmin?.displayName ?? "Admin"} updated website settings`,
      ipAddress: request.ip,
    });
    return { settings };
  });
}

export { ValidationError };
