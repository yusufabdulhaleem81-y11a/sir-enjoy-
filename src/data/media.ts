import type { MediaItem } from "../types/content";

/**
 * DEMO MEDIA ITEMS — fictional interviews, articles and appearances used
 * only to demonstrate the layout. Replace with real publications and links
 * once verified material exists.
 */

export const mediaItems: MediaItem[] = [
  {
    title: "Leading through the next decade of technology",
    outlet: "The Executive Review (demo)",
    date: "October 2026",
    category: "Interview",
    description:
      "Demo feature card. Placeholder description showing how a long-form executive interview will be summarised and linked.",
    image: "/images/media-stage.jpg",
    imageAlt: "Demo image: executive speaker on stage at a technology conference",
    url: "https://example.com/",
    featured: true,
  },
  {
    title: "The discipline behind bold strategy",
    outlet: "Founders Digest (demo)",
    date: "June 2026",
    category: "Article",
    description:
      "Demo article card. Placeholder description for a written op-ed on decision-making and leadership discipline.",
    image: "/images/media-writing.jpg",
    imageAlt: "Demo image: hand writing notes in a notebook beside a coffee cup",
    url: "https://example.com/",
  },
  {
    title: "Building companies that outlive hype cycles",
    outlet: "The Long Game Podcast (demo)",
    date: "March 2026",
    category: "Podcast",
    description:
      "Demo podcast card. Placeholder description for an audio episode on durable company building.",
    image: "/images/media-podcast.jpg",
    imageAlt: "Demo image: professional studio microphone in soft light",
    url: "https://example.com/",
  },
  {
    title: "Fireside: technology leadership in emerging markets",
    outlet: "Global Leadership Summit (demo)",
    date: "November 2025",
    category: "Speaking",
    description:
      "Demo speaking card. Placeholder description for a fireside conversation at an international summit.",
    image: "/images/media-conference.jpg",
    imageAlt: "Demo image: audience seated at a large industry conference",
    url: "https://example.com/",
  },
];
