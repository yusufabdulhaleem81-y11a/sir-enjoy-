import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import cookie from "@fastify/cookie";
import multipart from "@fastify/multipart";
import Fastify, { type FastifyInstance, type FastifyRequest } from "fastify";
import { cookieName, loadConfig, originAllowed, type AppConfig } from "./config.js";
import { createDatabase, type Database } from "./db.js";
import { registerErrorHandler, ForbiddenError } from "./errors.js";
import { requireAdmin, type AdminIdentity } from "./auth.js";
import { runMigrations } from "./migrations.js";
import { registerPublicRoutes } from "./routes/public.js";
import { registerAuthRoutes } from "./routes/auth.js";
import { registerAdminContentRoutes } from "./routes/adminContent.js";
import { registerAdminSingleRoutes } from "./routes/adminSingles.js";
import { registerAdminEnquiryRoutes } from "./routes/adminEnquiries.js";
import { registerAdminMediaRoutes } from "./routes/adminMedia.js";
import { registerAdminMiscRoutes } from "./routes/adminMisc.js";
import { registerAdminAccountRoutes } from "./routes/adminAccount.js";

declare module "fastify" {
  interface FastifyRequest {
    seAdmin?: AdminIdentity;
  }
}

export interface ServerContext {
  config: AppConfig;
  db: Database;
  /** Resolves the current admin identity or throws UnauthorizedError. */
  requireAdmin(request: FastifyRequest): Promise<AdminIdentity>;
  /** CSRF hardening: state-changing admin requests must come from allowed origins. */
  assertAdminOrigin(request: FastifyRequest): void;
}

function buildContext(config: AppConfig, db: Database): ServerContext {
  return {
    config,
    db,
    async requireAdmin(request: FastifyRequest): Promise<AdminIdentity> {
      return requireAdmin(db, config, request.cookies[cookieName]);
    },
    assertAdminOrigin(request: FastifyRequest): void {
      // SameSite=Lax already blocks cross-site cookie posts; this origin
      // check additionally blocks forged same-site and non-browser clients.
      const origin = request.headers.origin;
      if (config.isProduction && !originAllowed(config, origin)) {
        throw new ForbiddenError("Request origin is not allowed");
      }
      if (!config.isProduction) {
        // Dev convenience: allow tooling without an Origin header, but still
        // reject cross origins that are not allow-listed.
        if (origin && !originAllowed(config, origin)) {
          throw new ForbiddenError("Request origin is not allowed");
        }
      }
    },
  };
}

export async function buildServer(options?: { config?: AppConfig }): Promise<FastifyInstance> {
  const config = options?.config ?? loadConfig();
  const db = createDatabase(config);

  const app: FastifyInstance = Fastify({
    logger: {
      level: config.logLevel,
      redact: ["req.headers.cookie", "req.headers.authorization"],
      ...(process.env.NODE_ENV !== "production" ? { transport: { target: "pino-pretty", options: { translateTime: "HH:MM:ss", ignore: "pid,hostname,reqId" } } } : {}),
    },
    trustProxy: config.trustProxy,
    bodyLimit: Math.max(config.upload.maxBytes + 256 * 1024, 2 * 1024 * 1024),
    disableRequestLogging: false,
  });

  await app.register(helmet, {
    contentSecurityPolicy: false, // API serves JSON only; CSP governs the frontend
    crossOriginResourcePolicy: { policy: "cross-origin" },
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
  });

  await app.register(cors, {
    credentials: true,
    origin(origin, callback) {
      // No Origin (same-origin/curl) → allow; the cookie will simply not be
      // attached cross-site by browsers, and admin mutations also enforce
      // origin allow-listing separately.
      if (!origin || originAllowed(config, origin)) {
        callback(null, true);
      } else {
        callback(new ForbiddenError("Origin is not allowed"), false);
      }
    },
  });

  await app.register(cookie, {
    secret: undefined, // cookies are signed server-side session tokens; no signing needed
    parseOptions: {},
  });
  await app.register(multipart, {
    limits: {
      fileSize: config.upload.maxBytes,
      files: 1,
      fields: 0,
    },
  });

  await app.register(rateLimit, {
    global: true,
    max: config.rateLimit.globalMax,
    timeWindow: "1 minute",
    // Store counters in memory — single-instance deployments (Render free tier)
    addHeaders: {
      "x-ratelimit-limit": false,
      "x-ratelimit-remaining": false,
    },
    errorResponseBuilder: () => ({
      error: { code: "rate_limited", message: "Too many requests, please try again later" },
    }),
  });

  const context = buildContext(config, db);
  app.decorate("seContext", context);

  registerErrorHandler(app);

  app.get("/api/v1/health", { config: { rateLimit: { max: 60, timeWindow: "1 minute" } } } as never, async () => {
    let database = "down";
    try {
      await app.seContext.db.query("SELECT 1");
      database = "up";
    } catch {
      database = "down";
    }
    return {
      status: database === "up" ? "ok" : "degraded",
      version: "v1",
      checks: { database, storage: context.config.storage ? "configured" : "not_configured", email: context.config.smtp ? "configured" : "not_configured" },
      time: new Date().toISOString(),
    };
  });

  await registerPublicRoutes(app, context);
  await registerAuthRoutes(app, context);
  await registerAdminContentRoutes(app, context);
  await registerAdminSingleRoutes(app, context);
  await registerAdminEnquiryRoutes(app, context);
  await registerAdminMediaRoutes(app, context);
  await registerAdminMiscRoutes(app, context);
  await registerAdminAccountRoutes(app, context);

  app.addHook("onClose", async () => {
    await db.close();
  });

  return app;
}

declare module "fastify" {
  interface FastifyInstance {
    seContext: ServerContext;
  }
}

export async function startServer(): Promise<FastifyInstance> {
  const config = loadConfig();
  const app = await buildServer({ config });

  // Migrations run on boot so a fresh Render database self-provisions.
  const applied = await runMigrations(app.seContext.db, config.migrationsDir);
  if (applied.length > 0) {
    app.log.info({ applied }, "Applied database migrations");
  }

  await app.listen({ port: config.port, host: config.host });
  return app;
}
