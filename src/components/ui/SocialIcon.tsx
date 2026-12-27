import { Facebook, Instagram, Linkedin, Youtube } from "lucide-react";
import type { SocialPlatform } from "../../types/content";

/**
 * Social icons rendered from a single consistent set (Lucide + one custom
 * X glyph) so size and visual weight stay uniform across the site.
 */
export function SocialIcon({
  platform,
  className = "size-[18px]",
}: {
  platform: SocialPlatform;
  className?: string;
}) {
  if (platform === "x") {
    return <XGlyph className={className} />;
  }
  const Icon =
    platform === "linkedin"
      ? Linkedin
      : platform === "facebook"
        ? Facebook
        : platform === "instagram"
          ? Instagram
          : Youtube;
  return <Icon aria-hidden="true" className={className} strokeWidth={1.75} />;
}

/** Custom X (Twitter) glyph — Lucide's bird icon is retired branding. */
function XGlyph({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117Z" />
    </svg>
  );
}
