import { useRef } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { usePortfolio } from "../../content/PortfolioProvider";
import { AnimatedText } from "../../components/AnimatedText/AnimatedText";
import { Button } from "../../components/Buttons/Button";
import { SmartImage } from "../../components/ui/SmartImage";
import { EASE_CINEMATIC, fadeUp } from "../../animations/variants";

/**
 * HOME / HERO — cinematic entrance choreography:
 * badge → masked headline lines → intro → CTAs → traits, while the
 * portrait scales down into a framed mask with a slow parallax drift.
 */
export function Hero() {
  const { content } = usePortfolio();
  const { profile } = content;
  const sectionRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const portraitY = useTransform(scrollYProgress, [0, 1], [0, 80]);
  const glowY = useTransform(scrollYProgress, [0, 1], [0, -60]);
  const parallaxPortraitY = reduceMotion ? 0 : portraitY;

  return (
    <section
      id="home"
      ref={sectionRef}
      aria-label="Introduction"
      className="relative flex min-h-svh items-center overflow-hidden"
    >
      {/* Ambient background */}
      <div aria-hidden="true" className="absolute inset-0">
        <motion.div
          style={{ y: glowY }}
          className="absolute -top-48 right-[-12%] size-[44rem] rounded-full bg-bronze/12 blur-[150px]"
        />
        <div className="absolute bottom-[-25%] left-[-10%] size-[38rem] rounded-full bg-walnut/80 blur-[130px]" />
        <p className="absolute top-24 right-4 hidden font-display text-[16rem] leading-none font-semibold text-transparent select-none 2xl:block [-webkit-text-stroke:1px_rgba(168,132,98,0.16)]">
          SE
        </p>
      </div>

      <div className="site-container relative z-10 grid items-center gap-14 pt-32 pb-24 lg:grid-cols-12 lg:gap-12 lg:pt-28 lg:pb-28">
        {/* Copy */}
        <div className="lg:col-span-7">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            transition={{ duration: 0.8, ease: EASE_CINEMATIC, delay: 0.35 }}
            className="inline-flex items-center gap-3 rounded-full border border-bronze/30 bg-walnut/50 px-4 py-2"
          >
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-bronze"
            />
            <span className="text-[11px] font-bold tracking-[0.22em] text-bronze uppercase">
              {profile.role}{content.settings.demoBannerEnabled ? " — Concept demo" : ""}
            </span>
          </motion.div>

          <AnimatedText
            as="h1"
            lines={[
              { text: profile.heroHeadline[0] },
              {
                text: profile.heroHeadline[1],
                className: "italic text-bronze",
              },
            ]}
            delay={0.5}
            stagger={0.18}
            className="mt-8 font-display text-[clamp(3.1rem,8.2vw,6.75rem)] leading-[0.98] font-medium text-sand"
          />

          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            transition={{ duration: 0.8, ease: EASE_CINEMATIC, delay: 0.85 }}
            className="mt-8 max-w-xl text-base leading-relaxed text-sand/70 md:text-lg"
          >
            {profile.heroIntro}
          </motion.p>

          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            transition={{ duration: 0.8, ease: EASE_CINEMATIC, delay: 1 }}
            className="mt-10 flex flex-wrap items-center gap-4"
          >
            <Button href="#about">Explore the journey</Button>
            <Button href="#contact" variant="outline">
              Get in touch
            </Button>
          </motion.div>

          <motion.ul
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            transition={{ duration: 0.8, ease: EASE_CINEMATIC, delay: 1.15 }}
            aria-label="Leadership themes"
            className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-3"
          >
            {profile.heroTraits.map((trait, index) => (
              <li
                key={trait}
                className="flex items-center gap-8 text-xs font-bold tracking-[0.3em] text-sand/45 uppercase"
              >
                {trait}
                {index < profile.heroTraits.length - 1 && (
                  <span aria-hidden="true" className="h-px w-8 bg-sand/20" />
                )}
              </li>
            ))}
          </motion.ul>
        </div>

        {/* Cinematic portrait */}
        <div className="lg:col-span-5">
          <motion.div
            initial={{ opacity: 0, y: 56 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.2, ease: EASE_CINEMATIC, delay: 0.55 }}
            className="relative mx-auto max-w-md lg:max-w-none"
          >
            <motion.div style={{ y: parallaxPortraitY }}>
              {/* Offset frame + corner accent */}
              <div
                aria-hidden="true"
                className="absolute -inset-3 rounded-[30px] border border-bronze/25 md:-inset-4"
              />
              <div
                aria-hidden="true"
                className="absolute -top-4 -right-4 size-16 rounded-tr-[30px] border-t-2 border-r-2 border-bronze/70"
              />
              <div className="relative overflow-hidden rounded-[24px] border border-sand/10 shadow-[0_40px_80px_rgba(0,0,0,0.45)]">
                <motion.div
                  initial={{ scale: 1.16 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 1.7, ease: EASE_CINEMATIC, delay: 0.55 }}
                >
                  <SmartImage
                    eager
                    src={profile.heroImageUrl}
                    alt={profile.heroImageAlt}
                    className="aspect-[4/5] w-full object-cover"
                  />
                </motion.div>
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-espresso/75 via-transparent to-espresso/10"
                />
                {content.settings.demoBannerEnabled && (
                  <p className="absolute bottom-4 left-4 rounded-full border border-sand/20 bg-espresso/60 px-3 py-1.5 text-[10px] font-bold tracking-[0.18em] text-sand/80 uppercase backdrop-blur-sm">
                    Demo portrait — stock photo
                  </p>
                )}
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* Scroll indicator */}
      <motion.a
        href="#about"
        aria-label="Scroll to the About section"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 1.6 }}
        className="absolute bottom-7 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-3 md:flex"
      >
        <span className="text-[10px] font-bold tracking-[0.3em] text-sand/50 uppercase">
          Scroll
        </span>
        <span
          aria-hidden="true"
          className="relative h-12 w-px overflow-hidden bg-sand/15"
        >
          <motion.span
            className="absolute top-0 left-0 h-6 w-px bg-bronze"
            animate={{ y: [-26, 50] }}
            transition={{
              duration: 1.9,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        </span>
      </motion.a>
    </section>
  );
}
