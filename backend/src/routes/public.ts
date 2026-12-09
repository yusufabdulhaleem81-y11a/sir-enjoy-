import type { FastifyInstance } from "fastify";
import { getPublicBundle } from "../content.js";
import { createEnquiry } from "../enquiries.js";
import { sendEnquiryNotification } from "../email.js";
import { logActivity } from "../activity.js";
import { enquiryInput } from "../validation.js";
import { ValidationError } from "../errors.js";
import type { ServerContext } from "../app.js";

/**
 * Public, unauthenticated API. Only published content and the enquiry form
 * live here — enquiries are write-only for the public; reading them
 * requires an authenticated admin.
 */
export async function registerPublicRoutes(app: FastifyInstance, ctx: ServerContext): Promise<void> {
  app.get("/api/v1/public/content", async (_request, reply) => {
    const bundle = await getPublicBundle(ctx.db);
    void reply.header("Cache-Control", "public, max-age=0, s-maxage=60, stale-while-revalidate=300");
    return bundle;
  });

  app.post(
    "/api/v1/public/enquiries",
    {
      config: {
        rateLimit: { max: ctx.config.rateLimit.enquiryMax, timeWindow: "10 minutes" },
      } as never,
    },
    async (request, reply) => {
      const body = enquiryInput.safeParse(request.body ?? {});
      if (!body.success) {
        const details: Record<string, string> = {};
        for (const issue of body.error.issues) {
          const key = issue.path.length > 0 ? issue.path.map(String).join(".") : "_";
          if (!(key in details)) details[key] = issue.message;
        }
        throw new ValidationError("Please correct the highlighted fields", details);
      }
      const data = body.data;

      // Honeypot: bots fill hidden fields. Pretend success, store nothing.
      if (data._company !== undefined && data._company !== "") {
        request.log.warn({ ip: request.ip }, "Enquiry honeypot triggered");
        void reply.status(202);
        return { ok: true, id: null };
      }

      const enquiry = await createEnquiry(ctx.db, {
        fullName: data.fullName,
        email: data.email,
        organisation: data.organisation ?? null,
        website: data.website ?? null,
        enquiryType: data.enquiryType,
        subject: data.subject,
        message: data.message,
        ip: request.ip,
        userAgent: request.headers["user-agent"]?.slice(0, 300) ?? null,
      });

      try {
        await logActivity(ctx.db, {
          action: "enquiry_received",
          entityType: "enquiry",
          entityId: String(enquiry.id),
          summary: `New ${data.enquiryType} enquiry from ${data.fullName}`,
          ipAddress: request.ip,
        });
      } catch (error) {
        request.log.error({ err: error, enquiryId: enquiry.id }, "Could not record enquiry activity");
      }

      const notification = await sendEnquiryNotification(ctx.db, ctx.config, {
        id: String(enquiry.id),
        fullName: data.fullName,
        email: data.email,
        organisation: data.organisation ?? null,
        enquiryType: data.enquiryType,
        subject: data.subject,
        message: data.message,
        createdAt: new Date(),
      });
      request.log.info({ enquiryId: enquiry.id, notification: notification.detail }, "Enquiry received");

      void reply.status(201);
      return { ok: true, id: enquiry.id };
    },
  );
}
