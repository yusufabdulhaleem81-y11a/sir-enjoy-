import type { FastifyInstance } from "fastify";
import {
  addEnquiryNote,
  deleteEnquiry,
  getEnquiry,
  listEnquiries,
  setEnquiryRead,
  setEnquiryStatus,
} from "../enquiries.js";
import { logActivity } from "../activity.js";
import { enquiryListQuery, enquiryNoteInput, enquiryReadInput, enquiryStatusInput } from "../validation.js";
import { ValidationError } from "../errors.js";
import type { ServerContext } from "../app.js";

/** Private enquiry management — every route requires an authenticated admin. */
export async function registerAdminEnquiryRoutes(app: FastifyInstance, ctx: ServerContext): Promise<void> {
  app.addHook("preHandler", async (request) => {
    if (request.url.startsWith("/api/v1/admin/enquiries")) {
      request.seAdmin = await ctx.requireAdmin(request);
      if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method)) {
        ctx.assertAdminOrigin(request);
      }
    }
  });

  app.get("/api/v1/admin/enquiries", async (request) => {
    const query = enquiryListQuery.safeParse(request.query ?? {});
    if (!query.success) throw new ValidationError("Invalid list query");
    const { items, total, unread } = await listEnquiries(ctx.db, {
      q: query.data.q,
      status: query.data.status,
      read: query.data.read,
      limit: query.data.limit,
      offset: query.data.offset,
    });
    return { items, total, unread };
  });

  app.get("/api/v1/admin/enquiries/:id", async (request) => {
    const { id } = request.params as { id: string };
    return { enquiry: await getEnquiry(ctx.db, id) };
  });

  app.patch("/api/v1/admin/enquiries/:id/status", async (request) => {
    const { id } = request.params as { id: string };
    const body = enquiryStatusInput.safeParse(request.body ?? {});
    if (!body.success) throw body.error;
    const enquiry = await setEnquiryStatus(ctx.db, id, body.data.status);
    await logActivity(ctx.db, {
      adminId: request.seAdmin?.id,
      action: "enquiry_status",
      entityType: "enquiry",
      entityId: id,
      summary: `${request.seAdmin?.displayName ?? "Admin"} set enquiry status to ${body.data.status}`,
      ipAddress: request.ip,
    });
    return { enquiry };
  });

  app.patch("/api/v1/admin/enquiries/:id/read", async (request) => {
    const { id } = request.params as { id: string };
    const body = enquiryReadInput.safeParse(request.body ?? {});
    if (!body.success) throw body.error;
    const enquiry = await setEnquiryRead(ctx.db, id, body.data.read);
    return { enquiry };
  });

  app.post("/api/v1/admin/enquiries/:id/notes", async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = enquiryNoteInput.safeParse(request.body ?? {});
    if (!body.success) throw body.error;
    const note = await addEnquiryNote(ctx.db, id, request.seAdmin!.id, body.data.body);
    await logActivity(ctx.db, {
      adminId: request.seAdmin?.id,
      action: "enquiry_note",
      entityType: "enquiry",
      entityId: id,
      summary: `${request.seAdmin?.displayName ?? "Admin"} added a private note to an enquiry`,
      ipAddress: request.ip,
    });
    void reply.status(201);
    return { note };
  });

  app.delete("/api/v1/admin/enquiries/:id", async (request) => {
    const { id } = request.params as { id: string };
    await deleteEnquiry(ctx.db, id);
    await logActivity(ctx.db, {
      adminId: request.seAdmin?.id,
      action: "enquiry_delete",
      entityType: "enquiry",
      entityId: id,
      summary: `${request.seAdmin?.displayName ?? "Admin"} deleted an enquiry`,
      ipAddress: request.ip,
    });
    return { ok: true };
  });
}
