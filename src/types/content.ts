/**
 * Shared content types.
 *
 * All portfolio content lives in `src/data/*.ts` and is typed by this file.
 * Every entity below is demo/placeholder content until replaced with
 * information verified by Sir Enjoy — see docs/CONTENT-MANAGEMENT.md.
 */

export type SectionId =
  | "home"
  | "about"
  | "career"
  | "ventures"
  | "achievements"
  | "media"
  | "contact";

export interface NavLink {
  id: Exclude<SectionId, "home">;
  label: string;
}

export interface CareerMilestone {
  period: string;
  role: string;
  organisation: string;
  summary: string;
  highlights: string[];
  image?: string;
  imageAlt?: string;
}

export interface Venture {
  name: string;
  sector: string;
  role: string;
  description: string;
  image: string;
  imageAlt: string;
  /** Placeholder external link, when one is intended to exist. */
  website?: string;
}

export type AchievementCategory =
  | "Award"
  | "Certification"
  | "Milestone"
  | "Recognition";

export interface Achievement {
  title: string;
  organisation: string;
  period: string;
  category: AchievementCategory;
  description: string;
}

export type MediaCategory =
  | "Interview"
  | "Article"
  | "Podcast"
  | "Speaking"
  | "Press";

export interface MediaItem {
  title: string;
  outlet: string;
  date: string;
  category: MediaCategory;
  description: string;
  image: string;
  imageAlt: string;
  /** Placeholder external link. */
  url?: string;
  featured?: boolean;
}

export type SocialPlatform = "linkedin" | "x" | "facebook" | "instagram" | "youtube";

export interface SocialLink {
  label: string;
  href: string;
  icon: SocialPlatform;
  /** True while the href is a stand-in, not a real profile. */
  placeholder: boolean;
}
