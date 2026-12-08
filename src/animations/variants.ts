import type { Variants } from "motion/react";

/** Signature easing curve — fast start, long cinematic settle. */
export const EASE_CINEMATIC: [number, number, number, number] = [
  0.22, 1, 0.36, 1,
];

/**
 * Variants intentionally carry no transition of their own so that call
 * sites can tune `duration` and `delay` per element (e.g. hero choreography).
 */
export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 36 },
  visible: { opacity: 1, y: 0 },
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
};

/** Masked line reveal — used by AnimatedText for kinetic typography. */
export const maskUp: Variants = {
  hidden: { y: "110%" },
  visible: { y: "0%" },
};

export const stagger: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.09, delayChildren: 0.08 } },
};

/** Shared viewport config: reveal once, slightly before fully in view. */
export const viewportOnce = { once: true, margin: "-72px" } as const;
