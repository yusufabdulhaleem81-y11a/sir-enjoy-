import { z } from "zod";

/**
 * Content validators — one source of truth for the shape of every content
 * record, shared by the admin CRUD routes and the public content API.
 *
 * Length limits and the HTML-stripping rule (no tags/protocol URLs) are
 * enforced here so nothing unsafe can be stored, then rendered into the SPA.
 */

export const ACHIEVEMENT_CATEGORIES = ["Award", "Certification", "Milestone", "Recognition"] as const;
export const PUBLICATION_CATEGORIES = ["Interview", "Article", "Podcast", "Speaking", "Press"] as const;
export const ENQUIRY_STATUSES = ["new", "read", "in_progress", "responded", "completed", "archived"] as const;

export type AchievementCategory = (typeof ACHIEVEMENT_CATEGORIES)[number];
export type PublicationCategory = (typeof PUBLICATION_CATEGORIES)[number];
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

/** Max stored length for any single free-text field. */
export const MAX_TEXT = 5000;

const id = z.string().uuid();

const baseString = (max: number, label: string) =>
  z
    .string()
    .max(max, `${label} must be at most ${max} characters`)
    .refine((value) => !/<\s*\/?\s*[a-z]/i.test(value), `${label} must not contain HTML tags`);

const optionalText = z
  .string()
  .max(MAX_TEXT)
  .refine((value) => !/<\s*\/?\s*[a-z]/i.test(value), "must not contain HTML tags")
  .optional()
  .nullable();

const externalUrl = z
  .union([z.literal(""), z.string().trim().url()])
  .refine(
    (value) => value === "" || /^https?:\/\//i.test(value),
    "URL must start with http:// or https://",
  )
  .optional()
  .nullable()
  .transform((value) => (value === "" ? null : (value ?? null)));

/** Image URLs may be absolute http(s) URLs (e.g. Cloudinary) or safe root-relative paths (e.g. /images/hero-portrait.jpg). */
const imagePathOrUrl = z
  .union([z.literal(""), z.string().trim().max(2048)])
  .refine(
    (value) =>
      value === "" ||
      (/^https?:\/\/\S+$/i.test(value)) ||
      (/^\/(?!\/)[A-Za-z0-9._/-]+$/.test(value) && !value.includes("..")),
    "Image URL must be an http(s) URL or a site-relative path such as /images/...",
  )
  .optional()
  .nullable()
  .transform((value) => (value === "" ? null : (value ?? null)));

const mediumText = baseString(500, "This field");
const longText = baseString(MAX_TEXT, "This field");

export const careerItemInput = z
  .object({
    period: mediumText,
    role: mediumText,
    organisation: mediumText,
    summary: longText,
    highlights: z.array(mediumText).max(8),
    imageMediaId: id.nullable(),
    imageUrl: imagePathOrUrl,
    imageAlt: mediumText,
    sortOrder: z.number().int().min(0).max(9999),
  })
  .strict();

export const ventureInput = z
  .object({
    name: mediumText,
    sector: mediumText,
    role: mediumText,
    description: longText,
    website: externalUrl,
    imageMediaId: id.nullable(),
    imageUrl: imagePathOrUrl,
    imageAlt: mediumText,
    sortOrder: z.number().int().min(0).max(9999),
  })
  .strict();

export const achievementInput = z
  .object({
    title: mediumText,
    organisation: mediumText,
    period: mediumText,
    category: z.enum(ACHIEVEMENT_CATEGORIES),
    description: longText,
    imageMediaId: id.nullable(),
    imageUrl: imagePathOrUrl,
    imageAlt: mediumText,
    sortOrder: z.number().int().min(0).max(9999),
  })
  .strict();

export const publicationInput = z
  .object({
    title: mediumText,
    outlet: mediumText,
    dateLabel: mediumText,
    category: z.enum(PUBLICATION_CATEGORIES),
    description: longText,
    url: externalUrl,
    imageMediaId: id.nullable(),
    imageUrl: externalUrl,
    imageAlt: mediumText,
    isFeatured: z.boolean(),
    sortOrder: z.number().int().min(0).max(9999),
  })
  .strict();

export const profileInput = z
  .object({
    name: mediumText,
    wordmark: mediumText,
    role: mediumText,
    heroHeadline: z.array(mediumText).length(2),
    heroIntro: longText,
    heroTraits: z.array(mediumText).max(6),
    heroImageMediaId: id.nullable(),
    heroImageUrl: imagePathOrUrl,
    heroImageAlt: mediumText,
    aboutHeading: z.array(mediumText).length(2),
    aboutIntro: z.array(longText).max(10),
    philosophy: longText,
    values: z
      .array(z.object({ title: mediumText, description: longText }).strict())
      .max(8),
    approach: z
      .array(z.object({ step: mediumText, title: mediumText, description: longText }).strict())
      .max(8),
    portraitMediaId: id.nullable(),
    portraitUrl: imagePathOrUrl,
    portraitAlt: mediumText,
  })
  .strict();

export const contactInput = z
  .object({
    heading: z.array(mediumText).length(2),
    invitation: longText,
    email: z.string().trim().email().max(254),
    emailSubject: mediumText,
    note: longText,
    socials: z
      .array(
        z
          .object({
            label: mediumText,
            href: externalUrl,
            icon: z.enum(["linkedin", "x", "facebook", "instagram", "youtube"]),
            placeholder: z.boolean(),
          })
          .strict(),
      )
      .max(8),
  })
  .strict();

export const siteSettingsInput = z
  .object({
    seoTitle: mediumText,
    seoDescription: longText,
    sections: z
      .object({
        home: z.boolean(),
        about: z.boolean(),
        career: z.boolean(),
        ventures: z.boolean(),
        achievements: z.boolean(),
        media: z.boolean(),
        contact: z.boolean(),
        footer: z.boolean(),
      })
      .strict(),
    demoBannerEnabled: z.boolean(),
    demoBannerText: mediumText,
  })
  .strict();

export const enquiryInput = z
  .object({
    fullName: baseString(120, "Full name").refine((v) => v.trim().length >= 1, "Full name is required"),
    email: z.string().trim().email("Enter a valid email address").max(254),
    organisation: optionalText,
    website: externalUrl,
    enquiryType: baseString(80, "Enquiry type").refine((v) => v.trim().length >= 1, "Enquiry type is required"),
    subject: baseString(200, "Subject").refine((v) => v.trim().length >= 1, "Subject is required"),
    message: baseString(5000, "Message").refine((v) => v.trim().length >= 10, "Message must be at least 10 characters"),
    /** Honeypot — bots fill this, humans never see it. Non-empty values are silently discarded by the route handler. */
    _company: z.string().max(500).optional(),
  })
  .strict();

export const loginInput = z
  .object({
    email: z.string().trim().toLowerCase().email().max(254),
    password: z.string().min(1, "Password is required").max(200),
  })
  .strict();

export const forgotPasswordInput = z
  .object({
    email: z.string().trim().toLowerCase().email().max(254),
  })
  .strict();

export const resetPasswordInput = z
  .object({
    token: z.string().min(32).max(128).regex(/^[A-Za-z0-9_-]+$/),
    newPassword: z
      .string()
      .min(10, "New password must be at least 10 characters")
      .max(200)
      .refine((value) => /[a-z]/i.test(value) && /[0-9]/.test(value), "Include letters and numbers"),
  })
  .strict();

export const changePasswordInput = z
  .object({
    currentPassword: z.string().min(1).max(200),
    newPassword: z
      .string()
      .min(10, "New password must be at least 10 characters")
      .max(200)
      .refine((v) => /[a-z]/i.test(v) && /[0-9]/.test(v), "Include letters and numbers"),
  })
  .strict();

export const accountInput = z
  .object({
    displayName: baseString(120, "Display name").refine((v) => v.trim().length >= 1, "Display name is required"),
  })
  .strict();

export const enquiryStatusInput = z.object({ status: z.enum(ENQUIRY_STATUSES) }).strict();
export const enquiryReadInput = z.object({ read: z.boolean() }).strict();
export const enquiryNoteInput = z
  .object({ body: baseString(2000, "Note").refine((v) => v.trim().length >= 1, "Note is required") })
  .strict();

export const reorderInput = z.object({ ids: z.array(id).min(1).max(200) }).strict();

export const mediaUpdateInput = z
  .object({ altText: mediumText, caption: mediumText })
  .strict();

export const publishInput = z.object({ published: z.boolean() }).strict();

export const listQuery = z
  .object({
    q: z.string().trim().max(200).optional(),
    status: z.enum(["all", "published", "draft"]).optional().default("all"),
    limit: z.coerce.number().int().min(1).max(100).optional().default(50),
    offset: z.coerce.number().int().min(0).max(10000).optional().default(0),
  })
  .strict();

export const enquiryListQuery = z
  .object({
    q: z.string().trim().max(200).optional(),
    status: z.enum(["all", ...ENQUIRY_STATUSES]).optional().default("all"),
    read: z.enum(["all", "read", "unread"]).optional().default("all"),
    limit: z.coerce.number().int().min(1).max(100).optional().default(50),
    offset: z.coerce.number().int().min(0).max(10000).optional().default(0),
  })
  .strict();
