import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { apiRequest } from "../api/client";
import { achievements as fallbackAchievements } from "../data/achievements";
import { careerMilestones as fallbackCareer } from "../data/career";
import { contact as fallbackContact, socials as fallbackSocials } from "../data/contact";
import { mediaItems as fallbackMedia } from "../data/media";
import { profile as fallbackProfile } from "../data/profile";
import { ventures as fallbackVentures } from "../data/ventures";
import type {
  Achievement,
  CareerMilestone,
  MediaItem,
  SocialLink,
  Venture,
} from "../types/content";

type ProfileContent = typeof fallbackProfile & {
  heroImageUrl: string;
  heroImageAlt: string;
  portraitUrl: string;
  portraitAlt: string;
};

type ContactContent = typeof fallbackContact & { socials: SocialLink[] };
type SectionSettings = Record<
  "home" | "about" | "career" | "ventures" | "achievements" | "media" | "contact" | "footer",
  boolean
>;

interface PortfolioContent {
  profile: ProfileContent;
  contact: ContactContent;
  career: CareerMilestone[];
  ventures: Venture[];
  achievements: Achievement[];
  media: MediaItem[];
  settings: {
    sections: SectionSettings;
    demoBannerEnabled: boolean;
    demoBannerText: string;
    seoTitle: string;
    seoDescription: string;
  };
}

interface ContentState {
  content: PortfolioContent;
  loading: boolean;
  offline: boolean;
}

const enabledSections: SectionSettings = {
  home: true,
  about: true,
  career: true,
  ventures: true,
  achievements: true,
  media: true,
  contact: true,
  footer: true,
};

const fallbackContent: PortfolioContent = {
  profile: {
    ...fallbackProfile,
    heroImageUrl: "/images/hero-portrait.jpg",
    heroImageAlt: "Demo portrait: stock photograph of an executive, used as a temporary stand-in for Sir Enjoy",
    portraitUrl: "/images/about-portrait.jpg",
    portraitAlt: "Demo portrait: stock photograph of an executive, used as a temporary stand-in for Sir Enjoy",
  },
  contact: { ...fallbackContact, socials: fallbackSocials },
  career: fallbackCareer,
  ventures: fallbackVentures,
  achievements: fallbackAchievements,
  media: fallbackMedia,
  settings: {
    sections: enabledSections,
    demoBannerEnabled: true,
    demoBannerText: "Concept demo — all content is placeholder pending verification",
    seoTitle: "Sir Enjoy — Technology Executive & CEO | Personal Portfolio",
    seoDescription: "Concept portfolio with placeholder content pending verification.",
  },
};

const PortfolioContext = createContext<ContentState | null>(null);

function objectValue(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function text(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

function stringArray(value: unknown, fallback: string[]): string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string")
    ? value
    : fallback;
}

function categoryValue<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === "string" && allowed.includes(value as T) ? value as T : fallback;
}

function normalizeProfile(value: unknown): ProfileContent {
  const raw = objectValue(value);
  const values = Array.isArray(raw.values)
    ? raw.values.map(objectValue).map((item) => ({
        title: text(item.title, ""),
        description: text(item.description, ""),
      }))
    : fallbackProfile.values;
  const approach = Array.isArray(raw.approach)
    ? raw.approach.map(objectValue).map((item) => ({
        step: text(item.step, ""),
        title: text(item.title, ""),
        description: text(item.description, ""),
      }))
    : fallbackProfile.approach;

  return {
    name: text(raw.name, fallbackProfile.name),
    wordmark: text(raw.wordmark, fallbackProfile.wordmark),
    role: text(raw.role, fallbackProfile.role),
    heroHeadline: stringArray(raw.heroHeadline, fallbackProfile.heroHeadline),
    heroIntro: text(raw.heroIntro, fallbackProfile.heroIntro),
    heroTraits: stringArray(raw.heroTraits, fallbackProfile.heroTraits),
    heroImageUrl: text(raw.heroImageUrl, fallbackContent.profile.heroImageUrl),
    heroImageAlt: text(raw.heroImageAlt, fallbackContent.profile.heroImageAlt),
    aboutHeading: stringArray(raw.aboutHeading, fallbackProfile.aboutHeading),
    aboutIntro: stringArray(raw.aboutIntro, fallbackProfile.aboutIntro),
    philosophy: text(raw.philosophy, fallbackProfile.philosophy),
    values,
    approach,
    portraitUrl: text(raw.portraitUrl, fallbackContent.profile.portraitUrl),
    portraitAlt: text(raw.portraitAlt, fallbackContent.profile.portraitAlt),
  };
}

function normalizeContent(bundle: Record<string, unknown>): PortfolioContent {
  const settings = objectValue(bundle.settings);
  const sectionData = objectValue(settings.sections);
  const sections = Object.fromEntries(
    Object.keys(enabledSections).map((key) => [
      key,
      typeof sectionData[key] === "boolean" ? sectionData[key] : true,
    ]),
  ) as SectionSettings;
  const contactData = objectValue(bundle.contact);
  const socials = Array.isArray(contactData.socials)
    ? contactData.socials.map(objectValue).map((item) => ({
        label: text(item.label, "Social"),
        href: text(item.href, "#"),
        icon: categoryValue(item.icon, ["linkedin", "x", "instagram", "youtube"] as const, "linkedin"),
        placeholder: item.placeholder === true,
      }))
    : fallbackSocials;

  const career = Array.isArray(bundle.career)
    ? bundle.career.map(objectValue).map((item) => ({
        period: text(item.period, ""),
        role: text(item.role, ""),
        organisation: text(item.organisation, ""),
        summary: text(item.summary, ""),
        highlights: stringArray(item.highlights, []),
        image: text(item.imageUrl, ""),
        imageAlt: text(item.imageAlt, ""),
      }))
    : fallbackCareer;
  const ventures = Array.isArray(bundle.ventures)
    ? bundle.ventures.map(objectValue).map((item) => ({
        name: text(item.name, ""),
        sector: text(item.sector, ""),
        role: text(item.role, ""),
        description: text(item.description, ""),
        image: text(item.imageUrl, ""),
        imageAlt: text(item.imageAlt, ""),
        website: typeof item.website === "string" ? item.website : undefined,
      }))
    : fallbackVentures;
  const achievements = Array.isArray(bundle.achievements)
    ? bundle.achievements.map(objectValue).map((item) => ({
        title: text(item.title, ""),
        organisation: text(item.organisation, ""),
        period: text(item.period, ""),
        category: categoryValue(
          item.category,
          ["Award", "Certification", "Milestone", "Recognition"] as const,
          "Award",
        ),
        description: text(item.description, ""),
      }))
    : fallbackAchievements;
  const media = Array.isArray(bundle.media)
    ? bundle.media.map(objectValue).map((item) => ({
        title: text(item.title, ""),
        outlet: text(item.outlet, ""),
        date: text(item.dateLabel, ""),
        category: categoryValue(
          item.category,
          ["Interview", "Article", "Podcast", "Speaking", "Press"] as const,
          "Article",
        ),
        description: text(item.description, ""),
        image: text(item.imageUrl, ""),
        imageAlt: text(item.imageAlt, ""),
        url: typeof item.url === "string" ? item.url : undefined,
        featured: item.isFeatured === true,
      }))
    : fallbackMedia;

  return {
    profile: bundle.profile ? normalizeProfile(bundle.profile) : fallbackContent.profile,
    contact: {
      heading: stringArray(contactData.heading, fallbackContact.heading),
      invitation: text(contactData.invitation, fallbackContact.invitation),
      email: text(contactData.email, fallbackContact.email),
      emailSubject: text(contactData.emailSubject, fallbackContact.emailSubject),
      note: text(contactData.note, fallbackContact.note),
      socials,
    },
    career,
    ventures,
    achievements,
    media,
    settings: {
      sections,
      demoBannerEnabled: settings.demoBannerEnabled !== false,
      demoBannerText: text(settings.demoBannerText, fallbackContent.settings.demoBannerText),
      seoTitle: text(settings.seoTitle, fallbackContent.settings.seoTitle),
      seoDescription: text(settings.seoDescription, fallbackContent.settings.seoDescription),
    },
  };
}

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ContentState>({
    content: fallbackContent,
    loading: true,
    offline: false,
  });

  useEffect(() => {
    let active = true;
    apiRequest<Record<string, unknown>>("/public/content")
      .then((bundle) => {
        if (active) setState({ content: normalizeContent(bundle), loading: false, offline: false });
      })
      .catch(() => {
        if (active) setState({ content: fallbackContent, loading: false, offline: true });
      });
    return () => {
      active = false;
    };
  }, []);

  const value = useMemo(() => state, [state]);
  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePortfolio(): ContentState {
  const value = useContext(PortfolioContext);
  if (!value) throw new Error("usePortfolio must be used within PortfolioProvider");
  return value;
}
