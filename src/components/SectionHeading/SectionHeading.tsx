import { motion } from "motion/react";
import { AnimatedText } from "../AnimatedText/AnimatedText";
import { EASE_CINEMATIC } from "../../animations/variants";

interface SectionHeadingProps {
  eyebrow: string;
  lines: string[];
  description?: string;
  align?: "left" | "center";
}

/**
 * Consistent section opener: numbered eyebrow, oversized display title and
 * an optional supporting paragraph.
 */
export function SectionHeading({
  eyebrow,
  lines,
  description,
  align = "left",
}: SectionHeadingProps) {
  const centered = align === "center";
  return (
    <div className={centered ? "mx-auto max-w-3xl text-center" : "max-w-3xl"}>
      <motion.p
        initial={{ opacity: 0, x: centered ? 0 : -16 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, margin: "-64px" }}
        transition={{ duration: 0.7, ease: EASE_CINEMATIC }}
        className={`flex items-center gap-4 text-xs font-bold tracking-[0.32em] text-bronze uppercase ${
          centered ? "justify-center" : ""
        }`}
      >
        <span aria-hidden="true" className="h-px w-10 bg-bronze/60" />
        {eyebrow}
        {centered && <span aria-hidden="true" className="h-px w-10 bg-bronze/60" />}
      </motion.p>

      <AnimatedText
        lines={lines}
        as="h2"
        delay={0.08}
        className="mt-5 font-display text-[clamp(2.25rem,5.2vw,4rem)] leading-[1.04] font-medium text-sand"
      />

      {description && (
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-64px" }}
          transition={{ duration: 0.8, ease: EASE_CINEMATIC, delay: 0.24 }}
          className={`mt-6 text-base leading-relaxed text-sand/70 md:text-lg ${
            centered ? "mx-auto max-w-2xl" : ""
          }`}
        >
          {description}
        </motion.p>
      )}
    </div>
  );
}
