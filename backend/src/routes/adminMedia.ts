import type { FastifyInstance } from "fastify";
import { destroyAsset, storageConfigured, uploadImage } from "../storage.js";
import { logActivity } from "../activity.js";
import { mediaUpdateInput } from "../validation.js";
import { NotFoundError, ServiceUnavailableError, ValidationError } from "../errors.js";
import type { ServerContext } from "../app.js";

/**
 * Media library backed by Cloudinary.
 *
 * Files are size- and content-validated by the API before being streamed to
 * Cloudinary. Cloudinary credentials never reach the browser.
 */
export async function registerAdminMediaRoutes(app: FastifyInstance, ctx: ServerContext): Promise<void> {
  app.addHook("preHandler", async (request) => {
    if (request.url.startsWith("/api/v1/admin/media")) {
      request.seAdmin = await ctx.requireAdmin(request);
      if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method)) {
        ctx.assertAdminOrigin(request);
      }
    }
  });

  app.get("/api/v1/admin/media", async (request) => {
    const query = request.query as { limit?: string; offset?: string; q?: string } | undefined;
    const limit = Math.min(Math.max(Number(query?.limit ?? 50) || 50, 1), 100);
    const offset = Math.min(Math.max(Number(query?.offset ?? 0) || 0, 0), 10000);
    const params: unknown[] = [];
    let where = "";
    if (query?.q) {
      params.push(`%${query.q}%`);
      where = `WHERE alt_text ILIKE $1 OR caption ILIKE $1 OR public_id ILIKE $1`;
    }
    const totalResult = await ctx.db.query<{ count: string }>(
      `SELECT count(*)::text AS count FROM media_assets ${where}`,
      params,
    );
    params.push(limit, offset);
    const result = await ctx.db.query(
      `SELECT id, public_id, provider, format, width, height, bytes, url, alt_text, caption, folder, created_at
       FROM media_assets ${where}
       ORDER BY created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    );
    return { items: result.rows.map((row) => ({ ...row, altText: row.alt_text, publicId: row.public_id })), total: Number(totalResult.rows[0]?.count ?? 0) };
  });

  app.post("/api/v1/admin/media", async (request, reply) => {
    if (!storageConfigured(ctx.config)) {
      throw new ServiceUnavailableError(
        "Cloudinary image storage is not configured on the server. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET.",
      );
    }
    const file = await request.file({
      limits: { fileSize: ctx.config.upload.maxBytes, files: 1, fields: 0 },
    });
    if (!file) throw new ValidationError("Choose an image to upload");
    const buffer = await file.toBuffer();
    if (file.file.truncated) {
      throw new ValidationError(`Image exceeds the ${Math.floor(ctx.config.upload.maxBytes / (1024 * 1024))} MB limit`);
    }
    const asset = await uploadImage(ctx.config, buffer, file.mimetype);

    const result = await ctx.db.query(
      `INSERT INTO media_assets (public_id, format, width, height, bytes, url, alt_text, caption, folder, uploaded_by)
       VALUES ($1, $2, $3, $4, $5, $6, '', '', $7, $8)
       ON CONFLICT (public_id) DO UPDATE SET url = EXCLUDED.url
       RETURNING id, public_id, format, width, height, bytes, url, alt_text, caption, folder, created_at`,
      [
        asset.public_id,
        asset.format,
        asset.width,
        asset.height,
        asset.bytes,
        asset.secure_url,
        ctx.config.storage!.folder,
        request.seAdmin!.id,
      ],
    );

    await logActivity(ctx.db, {
      adminId: request.seAdmin?.id,
      action: "media_upload",
      entityType: "media_asset",
      entityId: String(result.rows[0].id),
      summary: `${request.seAdmin?.displayName ?? "Admin"} uploaded image ${asset.public_id}`,
      ipAddress: request.ip,
    });

    void reply.status(201);
    return { asset: result.rows[0] };
  });

  app.patch("/api/v1/admin/media/:id", async (request) => {
    const { id } = request.params as { id: string };
    const body = mediaUpdateInput.safeParse(request.body ?? {});
    if (!body.success) throw body.error;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
      throw new ValidationError("Invalid asset id");
    }
    const result = await ctx.db.query(
      `UPDATE media_assets SET alt_text = $2, caption = $3 WHERE id = $1
       RETURNING id, public_id, url, alt_text, caption, updated_at`,
      [id, body.data.altText, body.data.caption],
    );
    if (result.rows.length === 0) throw new NotFoundError("Media asset not found");
    await logActivity(ctx.db, {
      adminId: request.seAdmin?.id,
      action: "media_update",
      entityType: "media_asset",
      entityId: id,
      summary: `${request.seAdmin?.displayName ?? "Admin"} updated image metadata`,
      ipAddress: request.ip,
    });
    return { asset: result.rows[0] };
  });

  app.delete("/api/v1/admin/media/:id", async (request) => {
    const { id } = request.params as { id: string };
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
      throw new ValidationError("Invalid asset id");
    }
    const existing = await ctx.db.query<{ id: string; public_id: string }>(
      "SELECT id, public_id FROM media_assets WHERE id = $1",
      [id],
    );
    if (existing.rows.length === 0) throw new NotFoundError("Media asset not found");

    if (!storageConfigured(ctx.config)) {
      throw new ServiceUnavailableError("Cloudinary is not configured; the image cannot be deleted from storage.");
    }
    const usage = await ctx.db.query(
      `SELECT 1 FROM profiles
       WHERE data->>'heroImageMediaId' = $1 OR data->>'portraitMediaId' = $1
          OR draft_data->>'heroImageMediaId' = $1 OR draft_data->>'portraitMediaId' = $1
       UNION ALL SELECT 1 FROM career_items WHERE image_media_id::text = $1 OR draft_data->>'imageMediaId' = $1
       UNION ALL SELECT 1 FROM ventures WHERE image_media_id::text = $1 OR draft_data->>'imageMediaId' = $1
       UNION ALL SELECT 1 FROM achievements WHERE image_media_id::text = $1 OR draft_data->>'imageMediaId' = $1
       UNION ALL SELECT 1 FROM publications WHERE image_media_id::text = $1 OR draft_data->>'imageMediaId' = $1
       LIMIT 1`,
      [id],
    );
    if (usage.rows.length) throw new ValidationError("Replace or remove this image from drafts and published content first.");
    await destroyAsset(ctx.config, existing.rows[0].public_id);
    await ctx.db.query("DELETE FROM media_assets WHERE id = $1", [id]);
    await logActivity(ctx.db, {
      adminId: request.seAdmin?.id,
      action: "media_delete",
      entityType: "media_asset",
      entityId: id,
      summary: `${request.seAdmin?.displayName ?? "Admin"} deleted image ${existing.rows[0].public_id}`,
      ipAddress: request.ip,
    });
    return { ok: true };
  });
}
