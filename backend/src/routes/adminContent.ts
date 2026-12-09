import type { FastifyInstance } from "fastify";
import {
  COLLECTIONS,
  createCollectionItem,
  deleteCollectionItem,
  getCollectionItem,
  getMediaUrl,
  listCollection,
  publishCollectionItem,
  reorderCollection,
  saveCollectionDraft,
  toDbPayload,
  unpublishCollectionItem,
  type CollectionKey,
} from "../content.js";
import { logActivity } from "../activity.js";
import {
  achievementInput,
  careerItemInput,
  listQuery,
  publicationInput,
  publishInput,
  reorderInput,
  ventureInput,
} from "../validation.js";
import { ValidationError, NotFoundError } from "../errors.js";
import type { ServerContext } from "../app.js";

const INPUT_SCHEMAS = {
  career: careerItemInput,
  ventures: ventureInput,
  achievements: achievementInput,
  publications: publicationInput,
} as const;

function parseCollection(value: string): CollectionKey {
  if (Object.hasOwn(COLLECTIONS, value)) return value as CollectionKey;
  throw new NotFoundError("Unknown content collection");
}

/** Generic, fully-validated CRUD for the four content collections. */
export async function registerAdminContentRoutes(app: FastifyInstance, ctx: ServerContext): Promise<void> {
  app.addHook("preHandler", async (request) => {
    if (request.url.startsWith("/api/v1/admin/content")) {
      request.seAdmin = await ctx.requireAdmin(request);
      if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method)) {
        ctx.assertAdminOrigin(request);
      }
    }
  });

  app.get("/api/v1/admin/content/:collection", async (request) => {
    const collection = parseCollection((request.params as { collection: string }).collection);
    const query = listQuery.safeParse(request.query ?? {});
    if (!query.success) throw new ValidationError("Invalid list query");
    const { items, total } = await listCollection(ctx.db, collection, {
      q: query.data.q,
      status: query.data.status,
      limit: query.data.limit,
      offset: query.data.offset,
    });
    return { items, total };
  });

  app.get("/api/v1/admin/content/:collection/:id", async (request) => {
    const collection = parseCollection((request.params as { collection: string }).collection);
    const { id } = request.params as { id: string };
    return { item: await getCollectionItem(ctx.db, collection, id) };
  });

  app.post("/api/v1/admin/content/:collection", async (request, reply) => {
    const collection = parseCollection((request.params as { collection: string }).collection);
    const body = request.body as { data?: unknown; published?: boolean } | undefined;
    const parsed = INPUT_SCHEMAS[collection].safeParse(body?.data ?? {});
    if (!parsed.success) throw parsed.error;
    const data = parsed.data as unknown as Record<string, unknown>;
    const published = body?.published === true;

    const imageUrl = await getMediaUrl(ctx.db, (data.imageMediaId as string | null) ?? null);
    const payload = toDbPayload(collection, data, imageUrl);
    const item = await createCollectionItem(ctx.db, collection, payload, published);

    await logActivity(ctx.db, {
      adminId: request.seAdmin?.id,
      action: published ? "content_create_published" : "content_create_draft",
      entityType: collection,
      entityId: String(item.id),
      summary: `${request.seAdmin?.displayName ?? "Admin"} created ${collection} item "${String(item[Object.keys(item).find((k) => k === "name" || k === "role" || k === "title") ?? "id"] ?? "")}"${published ? " (published)" : " (draft)"}`,
      ipAddress: request.ip,
    });

    void reply.status(201);
    return { item };
  });

  app.put("/api/v1/admin/content/:collection/:id", async (request) => {
    const collection = parseCollection((request.params as { collection: string }).collection);
    const { id } = request.params as { id: string };
    const body = request.body as { data?: unknown; publish?: boolean } | undefined;
    const parsed = INPUT_SCHEMAS[collection].safeParse(body?.data ?? {});
    if (!parsed.success) throw parsed.error;
    const data = parsed.data as unknown as Record<string, unknown>;
    const publish = body?.publish === true;

    const imageUrl = await getMediaUrl(ctx.db, (data.imageMediaId as string | null) ?? null);
    const payload = toDbPayload(collection, data, imageUrl);
    const item = await saveCollectionDraft(ctx.db, collection, id, payload, publish);

    await logActivity(ctx.db, {
      adminId: request.seAdmin?.id,
      action: publish ? "content_update_published" : "content_update_draft",
      entityType: collection,
      entityId: id,
      summary: `${request.seAdmin?.displayName ?? "Admin"} updated ${collection} item${publish ? " and published" : " (draft saved)"}`,
      metadata: { publish },
      ipAddress: request.ip,
    });

    return { item };
  });

  app.post("/api/v1/admin/content/:collection/:id/publish", async (request) => {
    const collection = parseCollection((request.params as { collection: string }).collection);
    const { id } = request.params as { id: string };
    const body = publishInput.safeParse(request.body ?? {});
    if (!body.success) throw body.error;

    const item =
      body.data.published === true
        ? await publishCollectionItem(ctx.db, collection, id)
        : await (async () => {
            await unpublishCollectionItem(ctx.db, collection, id);
            return getCollectionItem(ctx.db, collection, id);
          })();

    await logActivity(ctx.db, {
      adminId: request.seAdmin?.id,
      action: body.data.published ? "content_publish" : "content_unpublish",
      entityType: collection,
      entityId: id,
      summary: `${request.seAdmin?.displayName ?? "Admin"} ${body.data.published ? "published" : "unpublished"} ${collection} item`,
      ipAddress: request.ip,
    });

    return { item };
  });

  app.delete("/api/v1/admin/content/:collection/:id", async (request) => {
    const collection = parseCollection((request.params as { collection: string }).collection);
    const { id } = request.params as { id: string };
    await deleteCollectionItem(ctx.db, collection, id);
    await logActivity(ctx.db, {
      adminId: request.seAdmin?.id,
      action: "content_delete",
      entityType: collection,
      entityId: id,
      summary: `${request.seAdmin?.displayName ?? "Admin"} deleted a ${collection} item`,
      ipAddress: request.ip,
    });
    return { ok: true };
  });

  app.post("/api/v1/admin/content/:collection/reorder", async (request) => {
    const collection = parseCollection((request.params as { collection: string }).collection);
    const body = reorderInput.safeParse(request.body ?? {});
    if (!body.success) throw body.error;
    await reorderCollection(ctx.db, collection, body.data.ids);
    await logActivity(ctx.db, {
      adminId: request.seAdmin?.id,
      action: "content_reorder",
      entityType: collection,
      summary: `${request.seAdmin?.displayName ?? "Admin"} reordered ${collection} items`,
      ipAddress: request.ip,
    });
    return { ok: true };
  });
}
