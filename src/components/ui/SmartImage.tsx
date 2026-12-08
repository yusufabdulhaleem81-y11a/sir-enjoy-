import { ImageOff } from "lucide-react";
import { useState } from "react";

const PLACEHOLDER_SRC = "/images/placeholder.svg";

interface SmartImageProps {
  src: string;
  alt: string;
  className?: string;
  /** Eager-load + high fetch priority (above-the-fold imagery only). */
  eager?: boolean;
}

/**
 * Image with a graceful fallback. If the asset is missing or fails to load,
 * the styled local placeholder SVG is shown instead of a broken image. If
 * even the placeholder fails, a CSS-only block is rendered so a broken
 * image icon never appears.
 *
 * The `alt` text is kept on the fallback (as `role="img"` + aria-label)
 * because the descriptions are written to stand in for the picture.
 */
export function SmartImage({ src, alt, className, eager = false }: SmartImageProps) {
  const [failed, setFailed] = useState(false);
  const [placeholderFailed, setPlaceholderFailed] = useState(false);

  if (failed && placeholderFailed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`grid place-items-center bg-gradient-to-br from-walnut to-espresso ${className ?? ""}`}
      >
        <ImageOff aria-hidden="true" className="size-8 text-bronze/50" strokeWidth={1.25} />
      </div>
    );
  }

  return (
    <img
      src={failed ? PLACEHOLDER_SRC : src}
      alt={alt}
      onError={() => (failed ? setPlaceholderFailed(true) : setFailed(true))}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : undefined}
      decoding="async"
      className={className}
    />
  );
}
