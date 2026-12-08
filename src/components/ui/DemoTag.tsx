import { Info } from "lucide-react";

interface DemoTagProps {
  label?: string;
  className?: string;
}

/**
 * Small chip marking an entity as placeholder/demo content, so nothing
 * fabricated can be mistaken for a verified fact.
 */
export function DemoTag({ label = "Demo entry", className = "" }: DemoTagProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-bronze/30 bg-bronze/10 px-3 py-1 text-[10px] font-bold tracking-[0.18em] text-bronze uppercase ${className}`}
    >
      <Info aria-hidden="true" className="size-3 shrink-0" />
      {label}
    </span>
  );
}
