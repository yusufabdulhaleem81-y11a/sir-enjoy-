import { motion } from "motion/react";
import type { ReactNode } from "react";
import { EASE_CINEMATIC, fadeUp, viewportOnce } from "../../animations/variants";

const tags = {
  div: motion.div,
  li: motion.li,
  article: motion.article,
} as const;

interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  /**
   * Element to render. Use `li` when the Reveal is a direct child of a
   * `ul`/`ol` so the list markup stays valid for assistive technology.
   */
  as?: keyof typeof tags;
}

/** Generic scroll-triggered fade-up wrapper for content blocks. */
export function Reveal({ children, className, delay = 0, as = "div" }: RevealProps) {
  // The motion tags share the props used here; cast keeps JSX typing simple.
  const Tag = tags[as] as typeof motion.div;
  return (
    <Tag
      className={className}
      variants={fadeUp}
      initial="hidden"
      whileInView="visible"
      viewport={viewportOnce}
      transition={{ duration: 0.8, ease: EASE_CINEMATIC, delay }}
    >
      {children}
    </Tag>
  );
}
