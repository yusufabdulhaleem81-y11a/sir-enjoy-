import type { NavLink } from "../types/content";

export const navLinks: NavLink[] = [
  { id: "about", label: "About" },
  { id: "career", label: "Career" },
  { id: "ventures", label: "Ventures" },
  { id: "achievements", label: "Recognition" },
  { id: "media", label: "Media" },
  { id: "contact", label: "Contact" },
];

/** Stable array of section ids used for scroll-spy observation. */
export const navSectionIds = ["home", ...navLinks.map((link) => link.id)] as const;
