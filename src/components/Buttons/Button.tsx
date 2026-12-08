import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";

type ButtonVariant = "primary" | "outline" | "ghost";

interface ButtonProps {
  href: string;
  children: ReactNode;
  variant?: ButtonVariant;
  /** Adds an arrow icon and opens the link in a new tab. */
  external?: boolean;
  className?: string;
  ariaLabel?: string;
}

const base =
  "group inline-flex items-center justify-center gap-2.5 rounded-full text-sm font-bold tracking-wide transition-all duration-300";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-bronze px-7 py-3.5 text-espresso shadow-[0_8px_30px_rgba(168,132,98,0.25)] hover:bg-sand hover:shadow-[0_8px_36px_rgba(213,196,174,0.3)] active:scale-[0.98]",
  outline:
    "border border-sand/25 px-7 py-3.5 text-sand hover:border-bronze hover:text-bronze active:scale-[0.98]",
  ghost: "px-1 py-1 text-bronze hover:text-sand",
};

export function Button({
  href,
  children,
  variant = "primary",
  external = false,
  className = "",
  ariaLabel,
}: ButtonProps) {
  return (
    <a
      href={href}
      aria-label={ariaLabel}
      className={`${base} ${variants[variant]} ${className}`}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {children}
      {external && (
        <ArrowUpRight
          aria-hidden="true"
          className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        />
      )}
    </a>
  );
}
