import { SmartImage } from "./SmartImage";

interface ProfilePortraitProps {
  src: string;
  alt: string;
  className?: string;
  eager?: boolean;
}

export function ProfilePortrait({ src, alt, className = "", eager = false }: ProfilePortraitProps) {
  if (src.trim()) {
    return (
      <SmartImage
        src={src}
        alt={alt}
        eager={eager}
        className={`object-cover object-[center_28%] ${className}`}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label="Sir Enjoy monogram"
      className={`relative grid place-items-center overflow-hidden bg-[radial-gradient(ellipse_at_68%_24%,rgba(168,132,98,0.2),transparent_40%),linear-gradient(145deg,#3a2418,#1a120e_68%)] ${className}`}
    >
      <span
        aria-hidden="true"
        className="absolute -right-8 -bottom-20 font-display text-[18rem] leading-none text-sand/[0.035] md:text-[22rem]"
      >
        SE
      </span>
      <div className="relative px-6 text-center">
        <span className="mx-auto grid size-36 place-items-center rounded-full border border-bronze/35 font-display text-5xl tracking-[0.14em] text-sand/85">
          SE
        </span>
      </div>
    </div>
  );
}
