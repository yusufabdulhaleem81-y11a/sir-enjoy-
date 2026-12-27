import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { apiRequest } from "../api/client";
import type {
  Achievement,
  CareerMilestone,
  MediaItem,
  SocialLink,
  Venture,
} from "../types/content";

interface ProfileContent {
  name: string;
  wordmark: string;
  role: string;
  heroHeadline: string[];
  heroIntro: string;
  heroTraits: string[];
  aboutHeading: string[];
  aboutIntro: string[];
  philosophy: string;
  values: Array<{ title: string; description: string }>;
  approach: Array<{ step: string; title: string; description: string }>;
  heroImageUrl: string;
  heroImageAlt: string;
  portraitUrl: string;
  portraitAlt: string;
}
interface ContactContent {
  heading: string[];
  invitation: string;
  email: string;
  emailSubject: string;
  note: string;
  socials: SocialLink[];
}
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
    name: "Sir Enjoy",
    wordmark: "SIR ENJOY",
    role: "Chief Executive Officer",
    heroHeadline: ["Sir Enjoy.", "Executive leadership."],
    heroIntro: "For professional enquiries, contact Sir Enjoy directly using the form below.",
    heroTraits: [],
    heroImageUrl: "",
    heroImageAlt: "Official portrait of Sir Enjoy",
    aboutHeading: ["Profile &", "leadership."],
    aboutIntro: [],
    philosophy: "",
    values: [],
    approach: [],
    portraitUrl: "",
    portraitAlt: "Official portrait of Sir Enjoy",
  },
  contact: {
    heading: ["A direct", "conversation."],
    invitation: "For professional enquiries, please use the secure contact form.",
    email: "",
    emailSubject: "",
    note: "",
    socials: [],
  },
  career: [],
  ventures: [],
  achievements: [],
  media: [],
  settings: {
    sections: enabledSections,
    demoBannerEnabled: false,
    demoBannerText: "",
    seoTitle: "Sir Enjoy | Executive Portfolio",
    seoDescription: "The professional portfolio of Sir Enjoy.",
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
    : [];
  const approach = Array.isArray(raw.approach)
    ? raw.approach.map(objectValue).map((item) => ({
        step: text(item.step, ""),
        title: text(item.title, ""),
        description: text(item.description, ""),
      }))
    : [];

  return {
    name: text(raw.name, ""),
    wordmark: text(raw.wordmark, ""),
    role: text(raw.role, ""),
    heroHeadline: stringArray(raw.heroHeadline, []),
    heroIntro: text(raw.heroIntro, ""),
    heroTraits: stringArray(raw.heroTraits, []),
    heroImageUrl: text(raw.heroImageUrl, fallbackContent.profile.heroImageUrl),
    heroImageAlt: text(raw.heroImageAlt, fallbackContent.profile.heroImageAlt),
    aboutHeading: stringArray(raw.aboutHeading, []),
    aboutIntro: stringArray(raw.aboutIntro, []),
    philosophy: text(raw.philosophy, ""),
    values,
    approach,
    portraitUrl: text(raw.portraitUrl, ""),
    portraitAlt: text(raw.portraitAlt, ""),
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
        icon: categoryValue(item.icon, ["linkedin", "x", "facebook", "instagram", "youtube"] as const, "linkedin"),
        placeholder: item.placeholder === true,
      }))
    : [];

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
    : [];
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
    : [];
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
    : [];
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
    : [];

  return {
    profile: normalizeProfile(bundle.profile),
    contact: {
      heading: stringArray(contactData.heading, []),
      invitation: text(contactData.invitation, ""),
      email: text(contactData.email, ""),
      emailSubject: text(contactData.emailSubject, ""),
      note: text(contactData.note, ""),
      socials,
    },
    career,
    ventures,
    achievements,
    media,
    settings: {
      sections,
      demoBannerEnabled: settings.demoBannerEnabled === true,
      demoBannerText: text(settings.demoBannerText, ""),
      seoTitle: text(settings.seoTitle, "Sir Enjoy"),
      seoDescription: text(settings.seoDescription, ""),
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
        if (!bundle.profile || !bundle.contact || !bundle.settings) {
          if (active) setState({ content: fallbackContent, loading: false, offline: false });
          return;
        }
        if (active) setState({ content: normalizeContent(bundle), loading: false, offline: false });
      })
      .catch(() => {
        if (active) setState({ content: fallbackContent, loading: false, offline: true });
      });
    return () => {
      active = false;
    };
  }, []);

  const value = useMemo(() => {
    const content = state.content.settings.demoBannerEnabled ? fallbackContent : state.content;
    const sections = { ...content.settings.sections };
    sections.about &&= Boolean(content.profile.aboutIntro.length || content.profile.philosophy || content.profile.values.length || content.profile.approach.length);
    for (const key of ["career", "ventures", "achievements", "media"] as const) {
      sections[key] &&= content[key].length > 0;
    }
    return { ...state, content: { ...content, settings: { ...content.settings, sections } } };
  }, [state]);
  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePortfolio(): ContentState {
  const value = useContext(PortfolioContext);
  if (!value) throw new Error("usePortfolio must be used within PortfolioProvider");
  return value;
}
