import path from "node:path";
import { z } from "zod";

/**
 * Environment-based configuration.
 *
 * Everything the server needs comes from environment variables and is
 * validated here, at startup, with every problem listed at once. Secrets are
 * never logged and never reach the frontend bundle.
 */

export const cookieName = "se_admin_session";

const booleanish = (fallback: boolean) =>
  z
    .string()
    .optional()
    .transform((value) => {
      if (value === undefined || value.trim() === "") return fallback;
      const normalised = value.trim().toLowerCase();
      if (["1", "true", "yes", "on"].includes(normalised)) return true;
      if (["0", "false", "no", "off"].includes(normalised)) return false;
      throw new Error(`Expected "true" or "false", received "${value}"`);
    });

const integer = (fallback: number, min: number, max: number) =>
  z
    .string()
    .optional()
    .transform((value) => {
      if (value === undefined || value.trim() === "") return fallback;
      const parsed = Number(value);
      if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
        throw new Error(`Expected an integer between ${min} and ${max}, received "${value}"`);
      }
      return parsed;
    });

const csv = (fallback: string[]) =>
  z
    .string()
    .optional()
    .transform((value) => {
      if (value === undefined || value.trim() === "") return fallback;
      return value
        .split(",")
        .map((entry) => entry.trim())
        .filter((entry) => entry.length > 0);
    });

const optionalSecret = z
  .string()
  .optional()
  .transform((value) => (value === undefined || value.trim() === "" ? null : value.trim()));

const optionalUrl = z
  .string()
  .optional()
  .transform((value) => {
    const trimmed = value?.trim() ?? "";
    if (trimmed === "") return null;
    if (!/^https?:\/\/\S+$/.test(trimmed)) throw new Error(`Expected a http(s) URL, received "${value}"`);
    return trimmed;
  });

const EnvSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).optional().default("development"),
    PORT: integer(8787, 1, 65535),
    HOST: z.string().optional().default("0.0.0.0"),
    LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).optional().default("info"),
    DATABASE_URL: z.string().trim().min(1, "DATABASE_URL is required"),

    CORS_ORIGINS: csv(["http://localhost:5173", "http://127.0.0.1:5173"]),
    TRUST_PROXY: booleanish(true),
    COOKIE_SECURE: booleanish(false),
    COOKIE_SAME_SITE: z.enum(["lax", "strict", "none"]).optional().default("lax"),
    SESSION_IDLE_DAYS: integer(7, 1, 30),
    SESSION_ABSOLUTE_DAYS: integer(30, 1, 90),
    PASSWORD_COST: integer(12, 4, 15),
    LOGIN_MAX_ATTEMPTS: integer(5, 1, 20),
    LOGIN_LOCK_MINUTES: integer(15, 1, 1440),

    RATE_LIMIT_GLOBAL_MAX: integer(300, 10, 100000),
    RATE_LIMIT_LOGIN_MAX: integer(10, 1, 1000),
    RATE_LIMIT_ENQUIRY_MAX: integer(10, 1, 1000),
    RATE_LIMIT_ADMIN_MAX: integer(600, 10, 100000),
    UPLOAD_MAX_MB: integer(10, 1, 10),

    CLOUDINARY_CLOUD_NAME: optionalSecret,
    CLOUDINARY_API_KEY: optionalSecret,
    CLOUDINARY_API_SECRET: optionalSecret,
    CLOUDINARY_FOLDER: z.string().optional().default("sir-enjoy"),

    SMTP_HOST: optionalSecret,
    SMTP_PORT: integer(587, 1, 65535),
    SMTP_SECURE: booleanish(false),
    SMTP_USER: optionalSecret,
    SMTP_PASS: optionalSecret,
    EMAIL_FROM: optionalSecret,
    ENQUIRY_NOTIFICATION_EMAIL: optionalSecret,
    FRONTEND_URL: optionalUrl,
  })
  .superRefine((env, ctx) => {
    const cloudinaryKeys = ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"] as const;
    const provided = cloudinaryKeys.filter((key) => env[key] !== null);
    if (provided.length > 0 && provided.length < cloudinaryKeys.length) {
      ctx.addIssue({
        code: "custom",
        message: `CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET must be set together (missing: ${cloudinaryKeys
          .filter((key) => env[key] === null)
          .join(", ")})`,
      });
    }
    if (env.SMTP_HOST !== null && env.SMTP_PORT > 65535) {
      ctx.addIssue({ code: "custom", message: "SMTP_PORT must be a valid port" });
    }
    if (env.NODE_ENV === "production" && env.PASSWORD_COST < 10) {
      ctx.addIssue({ code: "custom", message: "PASSWORD_COST must be at least 10 in production" });
    }
    if (env.NODE_ENV === "production" && !env.COOKIE_SECURE) {
      ctx.addIssue({ code: "custom", message: "COOKIE_SECURE must be true in production" });
    }
    if (env.COOKIE_SAME_SITE === "none" && !env.COOKIE_SECURE) {
      ctx.addIssue({ code: "custom", message: "COOKIE_SAME_SITE=none requires COOKIE_SECURE=true" });
    }
  });

export type RawEnv = Record<string, string | undefined>;

export interface StorageConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  folder: string;
}

export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string | null;
  pass: string | null;
  from: string;
}

export interface AppConfig {
  env: "development" | "test" | "production";
  isProduction: boolean;
  port: number;
  host: string;
  logLevel: string;
  databaseUrl: string;
  corsOrigins: string[];
  frontendUrl: string | null;
  trustProxy: boolean;
  cookie: { secure: boolean; sameSite: "lax" | "strict" | "none" };
  session: { idleDays: number; absoluteDays: number };
  passwordCost: number;
  login: { maxAttempts: number; lockMinutes: number };
  rateLimit: { globalMax: number; loginMax: number; enquiryMax: number; adminMax: number };
  upload: { maxBytes: number; allowedMime: readonly string[] };
  storage: StorageConfig | null;
  smtp: SmtpConfig | null;
  enquiryNotificationEmail: string | null;
  /** Absolute path of the directory holding the .sql migration files. */
  migrationsDir: string;
}

export const ALLOWED_IMAGE_MIME = ["image/jpeg", "image/png", "image/webp", "image/avif"] as const;

export function loadConfig(env: RawEnv = process.env, migrationsDir?: string): AppConfig {
  const selectedEnv = env.NODE_ENV ?? "development";
  const source = env.COOKIE_SECURE === undefined
    ? { ...env, COOKIE_SECURE: selectedEnv === "production" ? "true" : "false" }
    : env;
  const parsed = EnvSchema.safeParse(source);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => {
        const key = issue.path.length > 0 ? String(issue.path[0]) : "configuration";
        return `  - ${key}: ${issue.message}`;
      })
      .join("\n");
    throw new Error(`Invalid server configuration:\n${details}`);
  }
  const value = parsed.data;
  const isProduction = value.NODE_ENV === "production";
  const smtpConfigured = value.SMTP_HOST !== null;

  return {
    env: value.NODE_ENV,
    isProduction,
    port: value.PORT,
    host: value.HOST,
    logLevel: value.LOG_LEVEL,
    databaseUrl: value.DATABASE_URL,
    corsOrigins: value.CORS_ORIGINS,
    frontendUrl: value.FRONTEND_URL,
    trustProxy: value.TRUST_PROXY,
    cookie: { secure: value.COOKIE_SECURE, sameSite: value.COOKIE_SAME_SITE },
    session: { idleDays: value.SESSION_IDLE_DAYS, absoluteDays: value.SESSION_ABSOLUTE_DAYS },
    passwordCost: value.PASSWORD_COST,
    login: { maxAttempts: value.LOGIN_MAX_ATTEMPTS, lockMinutes: value.LOGIN_LOCK_MINUTES },
    rateLimit: {
      globalMax: value.RATE_LIMIT_GLOBAL_MAX,
      loginMax: value.RATE_LIMIT_LOGIN_MAX,
      enquiryMax: value.RATE_LIMIT_ENQUIRY_MAX,
      adminMax: value.RATE_LIMIT_ADMIN_MAX,
    },
    upload: { maxBytes: value.UPLOAD_MAX_MB * 1024 * 1024, allowedMime: ALLOWED_IMAGE_MIME },
    storage:
      value.CLOUDINARY_CLOUD_NAME && value.CLOUDINARY_API_KEY && value.CLOUDINARY_API_SECRET
        ? {
            cloudName: value.CLOUDINARY_CLOUD_NAME,
            apiKey: value.CLOUDINARY_API_KEY,
            apiSecret: value.CLOUDINARY_API_SECRET,
            folder: value.CLOUDINARY_FOLDER.replace(/^\/+|\/+$/g, ""),
          }
        : null,
    smtp: smtpConfigured
      ? {
          host: value.SMTP_HOST!,
          port: value.SMTP_PORT,
          secure: value.SMTP_SECURE,
          user: value.SMTP_USER,
          pass: value.SMTP_PASS,
          from: value.EMAIL_FROM ?? '"Sir Enjoy Portfolio" <no-reply@localhost>',
        }
      : null,
    enquiryNotificationEmail: value.ENQUIRY_NOTIFICATION_EMAIL,
    migrationsDir: migrationsDir ?? path.join(import.meta.dirname, "..", "migrations"),
  };
}

/** Origins allowed to call the API with credentials (CORS + CSRF origin check). */
export function originAllowed(config: AppConfig, origin: string | undefined): boolean {
  if (!origin) return false;
  return config.corsOrigins.includes(origin);
}
