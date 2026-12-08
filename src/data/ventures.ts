import type { Venture } from "../types/content";

/**
 * DEMO VENTURES — fictional businesses invented only to demonstrate the
 * layout. Every venture must be replaced (or removed) with verified
 * information before this site is shown as anything other than a demo.
 */

export const ventures: Venture[] = [
  {
    name: "Northwind Technologies",
    sector: "Enterprise Software",
    role: "Founder & CEO",
    description:
      "Demo venture card. Placeholder description showing how the flagship technology venture will be introduced — its products, market and ambition.",
    image: "/images/venture-tech.jpg",
    imageAlt: "Demo image: glowing global network visual representing a technology venture",
    website: "https://example.com/",
  },
  {
    name: "Helios Advisory Partners",
    sector: "Executive Advisory",
    role: "Principal",
    description:
      "Demo venture card. Placeholder description for an advisory practice supporting founders and boards on strategy and scale.",
    image: "/images/venture-meeting.jpg",
    imageAlt: "Demo image: professionals meeting around a boardroom table",
    website: "https://example.com/",
  },
  {
    name: "Bronze Orbit Labs",
    sector: "Deep Tech R&D",
    role: "Co-founder",
    description:
      "Demo venture card. Placeholder description for a research-driven laboratory exploring emerging technologies and applied innovation.",
    image: "/images/venture-hardware.jpg",
    imageAlt: "Demo image: macro photograph of a circuit board representing deep-tech research",
    website: "https://example.com/",
  },
  {
    name: "The Executive Table",
    sector: "Community Initiative",
    role: "Patron & Host",
    description:
      "Demo venture card. Placeholder description for a private forum convening technology leaders around long-term thinking.",
    image: "/images/venture-city.jpg",
    imageAlt: "Demo image: city skyline at dusk representing an executive community initiative",
  },
];
