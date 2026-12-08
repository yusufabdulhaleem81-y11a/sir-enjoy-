import { motion } from "motion/react";
import { EASE_CINEMATIC, maskUp } from "../../animations/variants";

export type AnimatedLine = string | { text: string; className?: string };

interface AnimatedTextProps {
  /** Each entry renders as its own masked line; objects allow per-line styling. */
  lines: AnimatedLine[];
  as?: "h1" | "h2" | "h3" | "p" | "span";
  className?: string;
  /** Classes applied to every animated line. */
  lineClassName?: string;
  delay?: number;
  stagger?: number;
}

const lineText = (line: AnimatedLine): string =>
  typeof line === "string" ? line : line.text;

/**
 * Kinetic typography: every line slides up from behind an overflow mask.
 *
 * The IntersectionObserver target is the never-transformed wrapper span.
 * (A transformed inner span sits fully outside its own overflow mask while
 * hidden, and browsers then report zero visible area, so whileInView on it
 * may never fire.) The inner span inherits the wrapper's variant state and
 * only carries the maskUp variant.
 *
 * Text is duplicated in an sr-only node so screen readers get a single,
 * uninterrupted reading; the animated lines are aria-hidden.
 */
export function AnimatedText({
  lines,
  as: Tag = "h2",
  className,
  lineClassName,
  delay = 0,
  stagger = 0.14,
}: AnimatedTextProps) {
  return (
    <Tag className={className}>
      <span className="sr-only">{lines.map(lineText).join(" ")}</span>
      {lines.map((line, index) => {
        const perLine =
          typeof line === "string" ? "" : ` ${line.className ?? ""}`;
        return (
          <motion.span
            key={lineText(line)}
            aria-hidden="true"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-48px" }}
            className="-mb-[0.12em] block overflow-hidden pb-[0.12em]"
          >
            <motion.span
              className={`block will-change-transform ${lineClassName ?? ""}${perLine}`}
              variants={maskUp}
              transition={{
                duration: 0.95,
                ease: EASE_CINEMATIC,
                delay: delay + index * stagger,
              }}
            >
              {lineText(line)}
            </motion.span>
          </motion.span>
        );
      })}
    </Tag>
  );
}
