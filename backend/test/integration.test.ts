/**
 * Backend integration tests — exercise the real server against a real
 * PostgreSQL database (TEST_DATABASE_URL). They cover auth + lockout, admin
 * CRUD with draft/publish visibility, settings, the enquiry pipeline and its
 * privacy, validation, rate limiting, CORS and image-storage gating.
 *
 * Setup (see docs/TESTING.md):
 *   createdb se_test
 *   DATABASE_URL=... TEST_DATABASE_URL=... npm test
 */
/* eslint-disable @typescript-eslint/no-explicit-any -- The API contract is exercised as parsed JSON over HTTP. */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import bcrypt from "bcryptjs";
import { createPasswordResetToken } from "../src/auth.js";
import pg from "pg";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import process from "node:process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKEND_ROOT = path.resolve(__dirname, "..");
const PORT = 8899;
const BASE = `http://127.0.0.1:${PORT}`;
const API = `${BASE}/api/v1`;
const ORIGIN = "http://localhost:5173";
const TEST_ADMIN_EMAIL = process.env.TEST_ADMIN_EMAIL ?? "admin@sir-enjoy.example";

const TEST_ENV: Record<string, string> = {
  NODE_ENV: "test",
  PORT: String(PORT),
  HOST: "127.0.0.1",
  LOG_LEVEL: "warn",
  DATABASE_URL: process.env.TEST_DATABASE_URL ?? "postgres://postgres@127.0.0.1:55432/se_test",
  CORS_ORIGINS: `${ORIGIN},http://localhost:8899`,
  COOKIE_SECURE: "false",
  PASSWORD_COST: "4",
  LOGIN_MAX_ATTEMPTS: "3",
  LOGIN_LOCK_MINUTES: "15",
  RATE_LIMIT_GLOBAL_MAX: "100000",
  RATE_LIMIT_LOGIN_MAX: "1000",
  RATE_LIMIT_ENQUIRY_MAX: "5",
  RATE_LIMIT_ADMIN_MAX: "100000",
  UPLOAD_MAX_MB: "4",
};

interface Client {
  cookie?: string;
}

async function request(
  method: string,
  url: string,
  options: {
    body?: unknown;
    client?: Client;
    origin?: string | null;
    raw?: boolean;
  } = {},
): Promise<{ status: number; headers: Record<string, string>; body: any; setCookie?: string }> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers["content-type"] = "application/json";
  if (options.origin !== null) headers.origin = options.origin ?? ORIGIN;
  if (options.client?.cookie) headers.cookie = options.client.cookie;

  const response = await fetch(`${API}${url}`, {
    method,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    redirect: "manual",
  });
  const setCookie = response.headers.get("set-cookie") ?? undefined;
  if (setCookie && options.client) options.client.cookie = setCookie.split(";")[0];
  const raw = await response.text();
  let body: any = raw;
  if (!options.raw) {
    try {
      body = JSON.parse(raw);
    } catch {
      body = raw;
    }
  }
  return {
    status: response.status,
    headers: Object.fromEntries(response.headers.entries()),
    body,
    setCookie,
  };
}

const describeIntegration = process.env.TEST_DATABASE_URL ? describe : describe.skip;

describeIntegration("backend integration", () => {
  let serverProcess: ReturnType<typeof spawn> | undefined;
  let serverLogs = "";

  before(async () => {
    // Ensure the disposable test admin exists with TEST_ADMIN_PASSWORD and clean state
    // so repeated runs against the same test database remain deterministic.
    const client = new pg.Client({ connectionString: TEST_ENV.DATABASE_URL });
    await client.connect();
    try {
      const password = process.env.TEST_ADMIN_PASSWORD ?? "";
      if (password) {
        const hash = await bcrypt.hash(password, 4);
        await client.query(
          `INSERT INTO admin_users (email, display_name, password_hash, role, is_active)
           VALUES ($1, 'Test Admin', $2, 'owner', true)
           ON CONFLICT (email) DO UPDATE
             SET password_hash = EXCLUDED.password_hash,
                 display_name = EXCLUDED.display_name,
                 is_active = true,
                 failed_login_attempts = 0,
                 locked_until = NULL`,
          [TEST_ADMIN_EMAIL, hash],
        );
      }
      await client.query("DELETE FROM enquiries");
      await client.query("DELETE FROM media_assets");
    } finally {
      await client.end();
    }

    serverProcess = spawn(
      process.execPath,
      ["--import", "tsx", path.join(BACKEND_ROOT, "src", "main.ts")],
      {
        cwd: BACKEND_ROOT,
        env: { ...process.env, ...TEST_ENV },
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    serverProcess.stdout?.on("data", (chunk: Buffer) => {
      serverLogs += chunk.toString();
    });
    serverProcess.stderr?.on("data", (chunk: Buffer) => {
      serverLogs += chunk.toString();
    });
    // Wait for readiness (migrations run on boot)
    const deadline = Date.now() + 180_000;
    while (Date.now() < deadline) {
      try {
        const res = await fetch(`${API}/health`);
        if (res.ok) return;
      } catch {
        // not ready yet
      }
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
    throw new Error(`Test server failed to start.\n${serverLogs.slice(-4000)}`);
  });

  after(() => {
    serverProcess?.kill();
    // Give the child a moment to exit
    return new Promise((resolve) => setTimeout(resolve, 500));
  });

  describe("health", () => {
    it("reports ok with database up", async () => {
      const res = await request("GET", "/health");
      assert.equal(res.status, 200);
      assert.equal(res.body.status, "ok");
      assert.equal(res.body.checks.database, "up");
    });
  });

  describe("public content", () => {
    it("serves the seeded content bundle", async () => {
      const res = await request("GET", "/public/content");
      assert.equal(res.status, 200);
      assert.ok(res.body.profile, "profile should be seeded");
      assert.equal(res.body.profile.name, "Sir Enjoy");
      assert.ok(Array.isArray(res.body.career));
      assert.ok(res.body.career.length >= 4, "demo career items should be seeded+published");
      assert.ok(Array.isArray(res.body.ventures) && res.body.ventures.length >= 4);
      assert.ok(Array.isArray(res.body.achievements) && res.body.achievements.length >= 6);
      assert.ok(Array.isArray(res.body.media) && res.body.media.length >= 4);
      assert.equal(res.body.settings.sections.about, true);
    });
  });

  describe("authentication", () => {
    const admin: Client = {};

    it("rejects wrong credentials with 401", async () => {
      const res = await request("POST", "/auth/login", { body: { email: TEST_ADMIN_EMAIL, password: "wrong-password" } });
      assert.equal(res.status, 401);
      assert.equal(res.body.error.code, "unauthorized");
    });

    it("rejects malformed payloads", async () => {
      const res = await request("POST", "/auth/login", { body: { email: "not-an-email", password: "" } });
      assert.equal(res.status, 400);
    });

    it("explains that password reset is unavailable without configured SMTP", async () => {
      const res = await request("POST", "/auth/forgot-password", {
        body: { email: TEST_ADMIN_EMAIL },
      });
      assert.equal(res.status, 503);
      assert.match(res.body.error.message, /Password reset email is not configured/);
    });

    it("rejects an invalid or expired password reset token", async () => {
      const res = await request("POST", "/auth/reset-password", {
        body: { token: "A".repeat(43), newPassword: "securepassword123" },
      });
      assert.equal(res.status, 400);
      assert.match(res.body.error.message, /reset link is invalid or expired/);
    });

    it("locks the account after repeated failures", async () => {
      // The baseline attempt above counts toward LOGIN_MAX_ATTEMPTS=3.
      await request("POST", "/auth/login", { body: { email: TEST_ADMIN_EMAIL, password: "wrong-password" } });
      const res = await request("POST", "/auth/login", { body: { email: TEST_ADMIN_EMAIL, password: "wrong-password" } });
      assert.equal(res.status, 401);
      const res2 = await request("POST", "/auth/login", { body: { email: TEST_ADMIN_EMAIL, password: process.env.TEST_ADMIN_PASSWORD ?? "x" } });
      // Even the correct password is refused while locked
      assert.equal(res2.status, 401);
      assert.match(res2.body.error.message, /Too many failed attempts|Invalid email or password/);
    });

    it("signs in with valid credentials after the lock expires in-DB", async () => {
      // Clear the lockout directly via the database used by the server
      const client = new pg.Client({ connectionString: TEST_ENV.DATABASE_URL });
      await client.connect();
      await client.query("UPDATE admin_users SET failed_login_attempts = 0, locked_until = NULL WHERE email = $1", [TEST_ADMIN_EMAIL]);
      await client.end();
      const res = await request("POST", "/auth/login", {
        client: admin,
        body: { email: TEST_ADMIN_EMAIL, password: process.env.TEST_ADMIN_PASSWORD ?? "" },
      });
      assert.equal(res.status, 200, `login failed: ${JSON.stringify(res.body)}`);
      assert.ok(res.body.admin.email.startsWith("admin@"));
      assert.ok(admin.cookie, "session cookie should be set");
    });

    it("returns the identity for /auth/me", async () => {
      const res = await request("GET", "/auth/me", { client: admin });
      assert.equal(res.status, 200);
      assert.ok(res.body.admin.id);
      assert.equal(res.body.admin.role, "owner");
    });

    it("refuses protected endpoints without a session", async () => {
      const res = await request("GET", "/admin/enquiries");
      assert.equal(res.status, 401);
      const res2 = await request("GET", "/admin/overview");
      assert.equal(res2.status, 401);
      const res3 = await request("GET", "/admin/account");
      assert.equal(res3.status, 401);
      const res4 = await request("GET", "/admin/settings");
      assert.equal(res4.status, 401);
    });

    it("refuses cross-origin admin mutations in production-like setups", async () => {
      // NODE_ENV=test → non-production path allows no-Origin tooling but
      // still rejects origins outside the allow-list.
      const res = await request("PUT", "/admin/settings", {
        client: admin,
        origin: "https://evil.example",
        body: { seoTitle: "x", seoDescription: "x", sections: { home: true, about: true, career: true, ventures: true, achievements: true, media: true, contact: true, footer: true }, demoBannerEnabled: false, demoBannerText: "x" },
      });
      assert.equal(res.status, 403);
    });
  });

  it("rejects expired and reused links, changes the password and revokes existing sessions", async () => {
    const client = new pg.Client({ connectionString: TEST_ENV.DATABASE_URL });
    await client.connect();
    const email = "recovery-" + crypto.randomUUID() + "@example.com";
    const oldPassword = crypto.randomUUID() + "A1";
    const newPassword = crypto.randomUUID() + "B2";
    const session: Client = {};
    try {
      const { rows } = await client.query(
        "INSERT INTO admin_users (email, display_name, password_hash, role) VALUES ($1, 'Recovery Test', $2, 'owner') RETURNING id",
        [email, await bcrypt.hash(oldPassword, 4)],
      );
      const signIn = (password: string) => request("POST", "/auth/login", { client: session, body: { email, password } });
      assert.equal((await signIn(oldPassword)).status, 200);
      const expired = createPasswordResetToken();
      const valid = createPasswordResetToken();
      await client.query(
        "INSERT INTO admin_password_reset_tokens (admin_id, token_hash, expires_at) VALUES ($1, $2, now() - interval '1 minute'), ($1, $3, now() + interval '30 minutes')",
        [rows[0].id, expired.hash, valid.hash],
      );
      const reset = (token: string) => request("POST", "/auth/reset-password", { body: { token, newPassword } });
      assert.equal((await reset(expired.raw)).status, 400);
      assert.equal((await reset(valid.raw)).status, 200);
      assert.equal((await reset(valid.raw)).status, 400);
      assert.equal((await request("GET", "/auth/me", { client: session })).status, 401);
      assert.equal((await signIn(oldPassword)).status, 401);
      assert.equal((await signIn(newPassword)).status, 200);
    } finally {
      await client.query("DELETE FROM admin_users WHERE email = $1", [email]);
      await client.end();
    }
  });

  describe("admin content CRUD + draft/publish", () => {
    const admin: Client = {};
    let draftId = "";

    before(async () => {
      const login = await request("POST", "/auth/login", {
        body: { email: TEST_ADMIN_EMAIL, password: process.env.TEST_ADMIN_PASSWORD ?? "" },
      });
      admin.cookie = login.setCookie?.split(";")[0];
    });

    const baseItem = () => ({
      period: "2099 — 2100",
      role: "Test Role",
      organisation: "Test Org (test)",
      summary: "Integration test entry",
      highlights: ["one", "two"],
      imageMediaId: null,
      imageUrl: null,
      imageAlt: "alt text",
      sortOrder: 999,
    });

    it("creates a draft that is hidden from the public", async () => {
      const res = await request("POST", "/admin/content/career", { client: admin, body: { data: baseItem(), published: false } });
      assert.equal(res.status, 201);
      assert.equal(res.body.item.isPublished, false);
      draftId = res.body.item.id;
      const pub = await request("GET", "/public/content");
      assert.equal(pub.body.career.some((item: { id: string }) => item.id === draftId), false);
    });

    it("lists drafts in the admin", async () => {
      const res = await request("GET", "/admin/content/career?status=draft", { client: admin });
      assert.equal(res.status, 200);
      assert.ok(res.body.items.some((item: { id: string }) => item.id === draftId));
    });

    it("publishes the draft and it becomes public", async () => {
      const res = await request("POST", `/admin/content/career/${draftId}/publish`, { client: admin, body: { published: true } });
      assert.equal(res.status, 200);
      assert.equal(res.body.item.isPublished, true);
      const pub = await request("GET", "/public/content");
      assert.ok(pub.body.career.some((item: { id: string }) => item.id === draftId));
    });

    it("saves an unpublished edit — public keeps the old version", async () => {
      const edited = { ...baseItem(), role: "Edited Role" };
      const res = await request("PUT", `/admin/content/career/${draftId}`, { client: admin, body: { data: edited, publish: false } });
      assert.equal(res.status, 200);
      const pub = await request("GET", "/public/content");
      const publicItem = pub.body.career.find((item: { id: string }) => item.id === draftId);
      assert.equal(publicItem.role, "Test Role", "public must still show the published version");
    });

    it("publishes the edit via the publish endpoint", async () => {
      await request("POST", `/admin/content/career/${draftId}/publish`, { client: admin, body: { published: true } });
      const pub = await request("GET", "/public/content");
      const publicItem = pub.body.career.find((item: { id: string }) => item.id === draftId);
      assert.equal(publicItem.role, "Edited Role");
    });

    it("rejects invalid payloads with field details", async () => {
      const res = await request("POST", "/admin/content/career", {
        client: admin,
        body: { data: { ...baseItem(), highlights: [1, 2] } },
      });
      assert.equal(res.status, 400);
      assert.equal(res.body.error.code, "validation_error");
    });

    it("rejects HTML/script injection in text fields", async () => {
      const res = await request("POST", "/admin/content/career", {
        client: admin,
        body: { data: { ...baseItem(), summary: "<script>alert(1)</script>" } },
      });
      assert.equal(res.status, 400);
    });

    it("unpublishes and hides from the public", async () => {
      const res = await request("POST", `/admin/content/career/${draftId}/publish`, { client: admin, body: { published: false } });
      assert.equal(res.status, 200);
      const pub = await request("GET", "/public/content");
      assert.equal(pub.body.career.some((item: { id: string }) => item.id === draftId), false);
    });

    it("reorders items", async () => {
      const list = await request("GET", "/admin/content/career", { client: admin });
      const ids: string[] = [...list.body.items.map((item: { id: string }) => item.id)].reverse();
      const res = await request("POST", "/admin/content/career/reorder", { client: admin, body: { ids } });
      assert.equal(res.status, 200);
      const list2 = await request("GET", "/admin/content/career", { client: admin });
      assert.deepEqual(
        list2.body.items.map((item: { id: string }) => item.id),
        ids,
      );
    });

    it("deletes the item", async () => {
      const res = await request("DELETE", `/admin/content/career/${draftId}`, { client: admin });
      assert.equal(res.status, 200);
      const gone = await request("GET", `/admin/content/career/${draftId}`, { client: admin });
      assert.equal(gone.status, 404);
    });

    it("saves and publishes the profile", async () => {
      const current = await request("GET", "/admin/site/profile", { client: admin });
      assert.equal(current.status, 200);
      assert.ok(current.body.record.data);
      const data = { ...current.body.record.data, name: "Sir Enjoy (edited)" };
      const draftSave = await request("PUT", "/admin/site/profile", { client: admin, body: { data, publish: false } });
      assert.equal(draftSave.status, 200);
      let pub = await request("GET", "/public/content");
      assert.equal(pub.body.profile.name, "Sir Enjoy", "draft must not leak");
      const publish = await request("POST", "/admin/site/profile/publish", { client: admin });
      assert.equal(publish.status, 200);
      pub = await request("GET", "/public/content");
      assert.equal(pub.body.profile.name, "Sir Enjoy (edited)");

      // restore
      await request("PUT", "/admin/site/profile", { client: admin, body: { data: { ...data, name: "Sir Enjoy" }, publish: true } });
    });

    it("updates settings and they apply immediately", async () => {
      const res = await request("PUT", "/admin/settings", {
        client: admin,
        body: {
          seoTitle: "Test Title",
          seoDescription: "Test description",
          sections: { home: true, about: true, career: true, ventures: false, achievements: true, media: true, contact: true, footer: true },
          demoBannerEnabled: true,
          demoBannerText: "Concept demo — all content is placeholder pending verification",
        },
      });
      assert.equal(res.status, 200);
      const pub = await request("GET", "/public/content");
      assert.equal(pub.body.settings.sections.ventures, false);
      // restore
      await request("PUT", "/admin/settings", {
        client: admin,
        body: {
          seoTitle: "Test Title",
          seoDescription: "Test description",
          sections: { home: true, about: true, career: true, ventures: true, achievements: true, media: true, contact: true, footer: true },
          demoBannerEnabled: true,
          demoBannerText: "Concept demo — all content is placeholder pending verification",
        },
      });
    });

    it("creates, privately edits, publishes and deletes each remaining collection type", async () => {
      const cases: Array<{
        collection: "ventures" | "achievements" | "publications";
        publicKey: "ventures" | "achievements" | "media";
        titleField: string;
        initialTitle: string;
        nextTitle: string;
        data: Record<string, unknown>;
      }> = [
        {
          collection: "ventures",
          publicKey: "ventures",
          titleField: "name",
          initialTitle: "Integration venture",
          nextTitle: "Updated integration venture",
          data: {
            name: "Integration venture",
            sector: "Testing",
            role: "Test role",
            description: "A test-only venture entry.",
            website: null,
            imageMediaId: null,
            imageUrl: null,
            imageAlt: "",
            sortOrder: 999,
          },
        },
        {
          collection: "achievements",
          publicKey: "achievements",
          titleField: "title",
          initialTitle: "Integration recognition",
          nextTitle: "Updated integration recognition",
          data: {
            title: "Integration recognition",
            organisation: "Test organisation",
            period: "2099",
            category: "Recognition",
            description: "A test-only recognition entry.",
            imageMediaId: null,
            imageUrl: null,
            imageAlt: "",
            sortOrder: 999,
          },
        },
        {
          collection: "publications",
          publicKey: "media",
          titleField: "title",
          initialTitle: "Integration publication",
          nextTitle: "Updated integration publication",
          data: {
            title: "Integration publication",
            outlet: "Test journal",
            dateLabel: "2099",
            category: "Article",
            description: "A test-only publication.",
            url: null,
            isFeatured: false,
            imageMediaId: null,
            imageUrl: null,
            imageAlt: "",
            sortOrder: 999,
          },
        },
      ];

      for (const testCase of cases) {
        const created = await request("POST", `/admin/content/${testCase.collection}`, {
          client: admin,
          body: { data: testCase.data, published: true },
        });
        assert.equal(created.status, 201);
        const id = created.body.item.id as string;
        const firstPublic = await request("GET", "/public/content");
        assert.ok(firstPublic.body[testCase.publicKey].some((item: { id: string }) => item.id === id));

        const updatedData = { ...testCase.data, [testCase.titleField]: testCase.nextTitle };
        const draft = await request("PUT", `/admin/content/${testCase.collection}/${id}`, {
          client: admin,
          body: { data: updatedData, publish: false },
        });
        assert.equal(draft.status, 200);
        const stillOriginal = await request("GET", "/public/content");
        const beforePublish = stillOriginal.body[testCase.publicKey].find((item: { id: string }) => item.id === id);
        assert.equal(beforePublish[testCase.titleField], testCase.initialTitle);

        const publish = await request("POST", `/admin/content/${testCase.collection}/${id}/publish`, {
          client: admin,
          body: { published: true },
        });
        assert.equal(publish.status, 200);
        const updatedPublic = await request("GET", "/public/content");
        const afterPublish = updatedPublic.body[testCase.publicKey].find((item: { id: string }) => item.id === id);
        assert.equal(afterPublish[testCase.titleField], testCase.nextTitle);

        const deleted = await request("DELETE", `/admin/content/${testCase.collection}/${id}`, { client: admin });
        assert.equal(deleted.status, 200);
      }
    });
  });

  describe("enquiries", () => {
    const admin: Client = {};
    const enquiry = {
      fullName: "Ada Tester",
      email: "ada@tester.example",
      organisation: "Testers Guild",
      enquiryType: "Speaking",
      subject: "Conference invitation",
      message: "We would love to invite Sir Enjoy to speak at our conference this year.",
    };

    before(async () => {
      const login = await request("POST", "/auth/login", {
        body: { email: TEST_ADMIN_EMAIL, password: process.env.TEST_ADMIN_PASSWORD ?? "" },
      });
      admin.cookie = login.setCookie?.split(";")[0];
    });

    it("accepts a valid public submission", async () => {
      const res = await request("POST", "/public/enquiries", { body: enquiry });
      assert.equal(res.status, 201);
      assert.ok(res.body.id);
    });

    it("rejects invalid submissions with field details", async () => {
      const res = await request("POST", "/public/enquiries", { body: { ...enquiry, email: "bad", message: "hi" } });
      assert.equal(res.status, 400);
      assert.ok(res.body.error.details.email);
      assert.ok(res.body.error.details.message);
    });

    it("silently swallows honeypot submissions", async () => {
      const res = await request("POST", "/public/enquiries", { body: { ...enquiry, _company: "spammy" } });
      assert.equal(res.status, 202);
      assert.equal(res.body.id, null);
    });

    it("rate limits public submissions", async () => {
      // RATE_LIMIT_ENQUIRY_MAX=5 per 10 minutes; 1 valid + 1 invalid + 1 honeypot used 3.
      const statuses: number[] = [];
      for (let i = 0; i < 3; i += 1) {
        const res = await request("POST", "/public/enquiries", { body: { ...enquiry, email: `r${i}@tester.example`, subject: `Rate test ${i}` } });
        statuses.push(res.status);
      }
      assert.equal(statuses.filter((status) => status === 201).length, 2, "one more 201 before the limit");
      assert.equal(statuses[2], 429, "fourth submission should be rate limited");
    });

    it("keeps enquiries private from unauthenticated visitors", async () => {
      const res = await request("GET", "/admin/enquiries", { origin: ORIGIN });
      assert.equal(res.status, 401);
      const detail = await request("GET", "/public/content");
      assert.equal(JSON.stringify(detail.body).includes("Ada Tester"), false, "enquiries must never appear in public content");
    });

    it("lists enquiries for the admin with unread count", async () => {
      const res = await request("GET", "/admin/enquiries", { client: admin });
      assert.equal(res.status, 200);
      assert.ok(res.body.total >= 3);
      assert.ok(res.body.unread >= 3);
      assert.ok(res.body.items.some((item: { fullName: string }) => item.fullName === "Ada Tester"));
    });

    it("shows the full detail with notes", async () => {
      const list = await request("GET", "/admin/enquiries", { client: admin });
      const first = list.body.items[0];
      const res = await request("GET", `/admin/enquiries/${first.id}`, { client: admin });
      assert.equal(res.status, 200);
      assert.ok(res.body.enquiry.notes);
      assert.equal(res.body.enquiry.message.length > 0, true);
    });

    it("marks read/unread and changes status", async () => {
      const list = await request("GET", "/admin/enquiries?read=unread", { client: admin });
      const first = list.body.items[0];
      const readRes = await request("PATCH", `/admin/enquiries/${first.id}/read`, { client: admin, body: { read: true } });
      assert.equal(readRes.status, 200);
      assert.ok(readRes.body.enquiry.readAt);
      const statusRes = await request("PATCH", `/admin/enquiries/${first.id}/status`, { client: admin, body: { status: "in_progress" } });
      assert.equal(statusRes.status, 200);
      assert.equal(statusRes.body.enquiry.status, "in_progress");
      const statusRes2 = await request("PATCH", `/admin/enquiries/${first.id}/status`, { client: admin, body: { status: "responded" } });
      assert.equal(statusRes2.body.enquiry.status, "responded");
    });

    it("adds private notes", async () => {
      const list = await request("GET", "/admin/enquiries", { client: admin });
      const first = list.body.items[0];
      const res = await request("POST", `/admin/enquiries/${first.id}/notes`, {
        client: admin,
        body: { body: "Called the organiser — confirmed for March." },
      });
      assert.equal(res.status, 201);
      const detail = await request("GET", `/admin/enquiries/${first.id}`, { client: admin });
      assert.ok(detail.body.enquiry.notes.some((note: { body: string }) => note.body.startsWith("Called the organiser")));
    });

    it("filters and searches", async () => {
      const filtered = await request("GET", "/admin/enquiries?q=Conference", { client: admin });
      assert.equal(filtered.status, 200);
      assert.ok(filtered.body.total >= 1);
      const archived = await request("GET", "/admin/enquiries?status=in_progress", { client: admin });
      assert.ok(archived.body.items.every((item: { status: string }) => item.status === "in_progress"));
    });

    it("records overview counts", async () => {
      const res = await request("GET", "/admin/overview", { client: admin });
      assert.equal(res.status, 200);
      assert.ok(res.body.counts.totalEnquiries >= 3);
      assert.ok(typeof res.body.counts.unreadEnquiries === "number");
    });

    it("logs activity", async () => {
      const res = await request("GET", "/admin/activity", { client: admin });
      assert.equal(res.status, 200);
      assert.ok(res.body.items.length >= 1);
      assert.ok(res.body.items.some((item: { action: string }) => item.action.startsWith("enquiry")));
    });
  });

  describe("media (Cloudinary-gated)", () => {
    const admin: Client = {};

    before(async () => {
      const login = await request("POST", "/auth/login", {
        body: { email: TEST_ADMIN_EMAIL, password: process.env.TEST_ADMIN_PASSWORD ?? "" },
      });
      admin.cookie = login.setCookie?.split(";")[0];
    });

    it("requires authentication", async () => {
      const res = await request("GET", "/admin/media");
      assert.equal(res.status, 401);
    });

    it("reports an empty library before any uploads", async () => {
      const res = await request("GET", "/admin/media", { client: admin });
      assert.equal(res.status, 200);
      assert.equal(res.body.total, 0);
    });

    it("requires server-side Cloudinary configuration for image upload", async () => {
      if (process.env.CLOUDINARY_CLOUD_NAME) return;
      const res = await request("POST", "/admin/media", { client: admin });
      assert.equal(res.status, 503);
      assert.match(res.body.error.message, /Cloudinary/);
    });
  });

  describe("CORS", () => {
    it("allows allow-listed origins", async () => {
      const res = await request("GET", "/health", { origin: ORIGIN, raw: true });
      assert.equal(res.status, 200);
      assert.match(res.headers["access-control-allow-origin"] ?? "", /localhost:5173/);
    });

    it("rejects foreign origins", async () => {
      const res = await request("GET", "/health", { origin: "https://evil.example", raw: true });
      assert.equal(res.status, 403);
    });
  });

  describe("account & logout", () => {
    const admin: Client = {};

    before(async () => {
      const login = await request("POST", "/auth/login", {
        body: { email: TEST_ADMIN_EMAIL, password: process.env.TEST_ADMIN_PASSWORD ?? "" },
      });
      admin.cookie = login.setCookie?.split(";")[0];
    });

    it("shows account details", async () => {
      const res = await request("GET", "/admin/account", { client: admin });
      assert.equal(res.status, 200);
      assert.ok(res.body.account.activeSessions >= 1);
    });

    it("updates the display name", async () => {
      const res = await request("PUT", "/admin/account", { client: admin, body: { displayName: "Sir Enjoy (Owner)" } });
      assert.equal(res.status, 200);
      const me = await request("GET", "/auth/me", { client: admin });
      assert.equal(me.body.admin.displayName, "Sir Enjoy (Owner)");
    });

    it("changes the password and revokes other sessions", async () => {
      const newPassword = `${process.env.TEST_ADMIN_PASSWORD ?? ""}2a`;
      const res = await request("PUT", "/admin/account/password", {
        client: admin,
        body: { currentPassword: process.env.TEST_ADMIN_PASSWORD ?? "", newPassword },
      });
      assert.equal(res.status, 200);
      // old password no longer works
      const oldLogin = await request("POST", "/auth/login", {
        body: { email: TEST_ADMIN_EMAIL, password: process.env.TEST_ADMIN_PASSWORD ?? "" },
      });
      assert.equal(oldLogin.status, 401);
      // new password works; keep the session usable for later tests
      const reLogin = await request("POST", "/auth/login", {
        body: { email: TEST_ADMIN_EMAIL, password: newPassword },
      });
      assert.equal(reLogin.status, 200);
      admin.cookie = reLogin.setCookie?.split(";")[0];
    });

    it("logs out and invalidates the session", async () => {
      const res = await request("POST", "/auth/logout", { client: admin });
      assert.equal(res.status, 200);
      const me = await request("GET", "/auth/me", { client: admin });
      assert.equal(me.status, 401);
    });
  });
});
