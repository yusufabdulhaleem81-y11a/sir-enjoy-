import type { SocialLink } from "../types/content";

/**
 * Contact details — PLACEHOLDERS ONLY.
 *
 * No real email address or social profile has been provided or invented.
 * These stand-in values are clearly labelled in the UI and must be replaced
 * with verified details after approval (docs/CONTENT-MANAGEMENT.md).
 */

export const contact = {
  heading: ["Let's build", "what comes next."],
  invitation:
    "For speaking invitations, press enquiries, advisory conversations or partnership proposals, reach out directly. Every message is read personally.",
  /** Placeholder address on the reserved .example TLD — impossible to be a real inbox. */
  email: "connect@sir-enjoy.example",
  emailSubject: "Professional enquiry — Sir Enjoy portfolio",
  note: "Placeholder contact details shown for the concept demo. A contact form is intentionally omitted: real message submission would require an external form service or backend, which this frontend-only build does not include.",
};

export const socials: SocialLink[] = [
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/",
    icon: "linkedin",
    placeholder: true,
  },
  {
    label: "X (Twitter)",
    href: "https://x.com/",
    icon: "x",
    placeholder: true,
  },
  {
    label: "Instagram",
    href: "https://www.instagram.com/",
    icon: "instagram",
    placeholder: true,
  },
  {
    label: "YouTube",
    href: "https://www.youtube.com/",
    icon: "youtube",
    placeholder: true,
  },
];
