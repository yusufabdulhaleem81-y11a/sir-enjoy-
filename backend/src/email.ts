import nodemailer from "nodemailer";
import type { AppConfig } from "./config.js";
import type { Database } from "./db.js";

/**
 * Enquiry email notification — opportunistic integration.
 *
 * If SMTP_* environment variables are configured, a notification is sent to
 * ENQUIRY_NOTIFICATION_EMAIL when a new enquiry arrives. Delivery failures
 * are logged and surfaced in activity logs, never faked as success and never
 * thrown at the visitor (their submission is already safely stored).
 */

export interface NewEnquiryNotification {
  id: string;
  fullName: string;
  email: string;
  organisation: string | null;
  enquiryType: string;
  subject: string;
  message: string;
  createdAt: Date;
}

export async function sendPasswordResetEmail(
  config: AppConfig,
  email: string,
  resetUrl: string,
): Promise<void> {
  if (!config.smtp) {
    throw new Error("SMTP is not configured");
  }

  const transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure,
    auth: config.smtp.user && config.smtp.pass ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
  });
  const safeUrl = escapeHtml(resetUrl);

  await transporter.sendMail({
    from: config.smtp.from,
    to: email,
    subject: "Reset your Sir Enjoy portfolio admin password",
    text: [
      "A password reset was requested for your Sir Enjoy portfolio administrator account.",
      "",
      `Use this link within 30 minutes: ${resetUrl}`,
      "",
      "If you did not request this, you can ignore this email.",
    ].join("\n"),
    html: `<p>A password reset was requested for your Sir Enjoy portfolio administrator account.</p>
<p><a href="${safeUrl}">Reset your password</a></p>
<p>This link expires in 30 minutes. If you did not request this, you can ignore this email.</p>`,
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function smtpConfigured(config: AppConfig): boolean {
  return config.smtp !== null;
}

export async function sendEnquiryNotification(
  db: Database,
  config: AppConfig,
  enquiry: NewEnquiryNotification,
): Promise<{ sent: boolean; detail: string }> {
  if (!config.smtp) {
    return { sent: false, detail: "SMTP not configured — set SMTP_* environment variables to enable notifications" };
  }

  const recipient = config.enquiryNotificationEmail;
  if (!recipient) {
    return { sent: false, detail: "ENQUIRY_NOTIFICATION_EMAIL not set — notification skipped" };
  }

  const transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure,
    auth: config.smtp.user && config.smtp.pass ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
  });

  const rows: Array<[string, string]> = [
    ["From", `${enquiry.fullName} <${enquiry.email}>`],
    ["Type", enquiry.enquiryType],
    ["Organisation", enquiry.organisation ?? "—"],
    ["Received", enquiry.createdAt.toISOString()],
  ];

  try {
    await transporter.sendMail({
      from: config.smtp.from,
      to: recipient,
      replyTo: enquiry.email,
      subject: `[Portfolio enquiry] ${enquiry.subject.replace(/[\r\n]/g, " ")}`,
      text: [
        `New enquiry #${enquiry.id}`,
        "",
        ...rows.map(([k, v]) => `${k}: ${v}`),
        "",
        enquiry.message,
      ].join("\n"),
      html: `<h2>New enquiry</h2>
<table cellpadding="4" style="border-collapse:collapse">
${rows.map(([k, v]) => `<tr><td><strong>${escapeHtml(k)}</strong></td><td>${escapeHtml(v)}</td></tr>`).join("")}
</table>
<p>${escapeHtml(enquiry.message).replace(/\n/g, "<br>")}</p>`,
    });
    return { sent: true, detail: `notification emailed to ${recipient}` };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[email] enquiry notification failed:", message);
    try {
      await db.query(
        `INSERT INTO activity_logs (action, entity_type, entity_id, summary)
         VALUES ($1, $2, $3, $4)`,
        ["email_failed", "enquiry", enquiry.id, `Notification email failed: ${message}`],
      );
    } catch {
      // already best-effort
    }
    return { sent: false, detail: `notification failed: ${message}` };
  }
}
