import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { loadConfig } from "../src/config.js";
import { createPasswordResetToken, hashPasswordResetToken } from "../src/auth.js";
import { changePasswordInput, contactInput, enquiryInput, forgotPasswordInput, resetPasswordInput, siteSettingsInput } from "../src/validation.js";
import { validateImageBuffer } from "../src/storage.js";

const developmentConfig = loadConfig({
  NODE_ENV: "test",
  DATABASE_URL: "postgres://localhost/sir_enjoy_test",
  COOKIE_SECURE: "false",
  UPLOAD_MAX_MB: "1",
});
const defaultUploadConfig = loadConfig({
  NODE_ENV: "test",
  DATABASE_URL: "postgres://localhost/sir_enjoy_test",
  COOKIE_SECURE: "false",
});

describe("environment configuration", () => {
  it("requires secure cookies and a strong password cost in production", () => {
    assert.throws(() => loadConfig({
      NODE_ENV: "production",
      DATABASE_URL: "postgres://localhost/sir_enjoy",
      PASSWORD_COST: "8",
      COOKIE_SECURE: "false",
    }), /COOKIE_SECURE must be true|PASSWORD_COST must be at least 10/);
  });

  it("accepts a secure production configuration", () => {
    const config = loadConfig({
      NODE_ENV: "production",
      DATABASE_URL: "postgres://localhost/sir_enjoy",
      COOKIE_SECURE: "true",
      COOKIE_SAME_SITE: "none",
      PASSWORD_COST: "12",
    });
    assert.equal(config.cookie.secure, true);
    assert.equal(config.isProduction, true);
  });
});

describe("public input validation", () => {
  it("accepts Facebook as a contact social platform", () => {
    const result = contactInput.safeParse({
      heading: ["Let's connect", "professionally."],
      invitation: "Contact me for professional enquiries.",
      email: "owner@example.com",
      emailSubject: "Portfolio enquiry",
      note: "",
      socials: [{
        label: "Facebook",
        href: "https://www.facebook.com/share/example",
        icon: "facebook",
        placeholder: false,
      }],
    });
    assert.equal(result.success, true);
  });

  it("accepts valid enquiries and rejects short messages and HTML", () => {
    const valid = enquiryInput.safeParse({
      fullName: "Ada Example",
      email: "ada@example.com",
      organisation: "",
      website: "",
      enquiryType: "Speaking",
      subject: "Invitation",
      message: "Please share more information about a speaking engagement.",
      _company: "",
    });
    assert.equal(valid.success, true);

    const invalid = enquiryInput.safeParse({
      fullName: "Ada Example",
      email: "ada@example.com",
      enquiryType: "Speaking",
      subject: "Invitation",
      message: "<script>x</script>",
    });
    assert.equal(invalid.success, false);
  });

  it("requires all eight public-section toggles", () => {
    const valid = {
      seoTitle: "Portfolio",
      seoDescription: "Professional portfolio",
      sections: {
        home: true,
        about: true,
        career: true,
        ventures: true,
        achievements: true,
        media: true,
        contact: true,
        footer: true,
      },
      demoBannerEnabled: true,
      demoBannerText: "Concept demo",
    };
    assert.equal(siteSettingsInput.safeParse(valid).success, true);
    assert.equal(siteSettingsInput.safeParse({
      ...valid,
      sections: { ...valid.sections, contact: undefined },
    }).success, false);
  });
});

describe("password reset", () => {
  it("requires letters and numbers when changing an admin password", () => {
    assert.equal(
      changePasswordInput.safeParse({ currentPassword: "current", newPassword: "lettersOnly" }).success,
      false,
    );
    assert.equal(
      changePasswordInput.safeParse({ currentPassword: "current", newPassword: "letters1234" }).success,
      true,
    );
  });

  it("normalizes reset request emails and rejects invalid addresses", () => {
    assert.deepEqual(forgotPasswordInput.parse({ email: "  ADMIN@example.com " }), {
      email: "admin@example.com",
    });
    assert.equal(forgotPasswordInput.safeParse({ email: "not-an-email" }).success, false);
  });

  it("creates opaque one-time token material and validates reset passwords", () => {
    const first = createPasswordResetToken();
    const second = createPasswordResetToken();
    assert.notEqual(first.raw, second.raw);
    assert.equal(first.hash, hashPasswordResetToken(first.raw));
    assert.notEqual(first.raw, first.hash);
    assert.equal(
      resetPasswordInput.safeParse({ token: first.raw, newPassword: "securepassword123" }).success,
      true,
    );
    assert.equal(
      resetPasswordInput.safeParse({ token: first.raw, newPassword: "short" }).success,
      false,
    );
  });
});

describe("image validation", () => {
  it("accepts a JPEG upload larger than the old 4 MB default", () => {
    const image = Buffer.alloc(5 * 1024 * 1024);
    image.set([0xff, 0xd8, 0xff]);
    assert.doesNotThrow(() => validateImageBuffer(defaultUploadConfig, "image/jpeg", image));
  });

  it("rejects mismatched mime types and files above the configured limit", () => {
    assert.throws(
      () => validateImageBuffer(developmentConfig, "image/png", Buffer.from([0xff, 0xd8, 0xff])),
      /contents do not match/,
    );
    assert.throws(
      () => validateImageBuffer(developmentConfig, "image/jpeg", Buffer.alloc(1024 * 1024 + 1)),
      /between 1 byte and 1 MB/,
    );
  });
});
