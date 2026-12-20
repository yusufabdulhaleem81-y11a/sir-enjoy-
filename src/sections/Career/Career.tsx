import { useRef } from "react";
import { motion, useScroll, useSpring } from "motion/react";
import { Check } from "lucide-react";
import { usePortfolio } from "../../content/PortfolioProvider";
import { SectionHeading } from "../../components/SectionHeading/SectionHeading";
import { Reveal } from "../../components/Reveal/Reveal";
import { DemoTag } from "../../components/ui/DemoTag";
import { SmartImage } from "../../components/ui/SmartImage";
import { ContentPlaceholder } from "../../components/ui/ContentPlaceholder";

/**
 * CAREER JOURNEY — vertical timeline with a scroll-driven progress line and
 * progressive reveals. Alternating desktop layout, single rail on mobile.
 * All entries are clearly labelled demo entries.
 */
export function Career() {
  const { content } = usePortfolio();
  const careerMilestones = content.career;
  const isDemo = content.settings.demoBannerEnabled;
  const listRef = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({
    target: listRef,
    offset: ["start 72%", "end 68%"],
  });
  const progress = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });

  return (
    <section
      id="career"
      aria-label="Career journey"
      className="relative border-y border-sand/5 bg-walnut/15 py-24 md:py-36"
    >
      <div className="site-container">
        <SectionHeading
          eyebrow="Career Journey"
          lines={["Experience &", "leadership."]}
          description={isDemo
            ? "Milestones, positions and organisations across the professional journey. The timeline below demonstrates the presentation style — every entry is a labelled placeholder."
            : "Milestones, positions and organisations across the professional journey."}
        />

        {careerMilestones.length === 0 ? (
          <ContentPlaceholder
            title="Career history pending verification"
            description="Roles, organisations and dates will appear here once they have been confirmed."
          />
        ) : <div className="relative mt-16 md:mt-24">
          {/* Rail + scroll-driven progress */}
          <div
            aria-hidden="true"
            className="absolute top-1 bottom-1 left-[13px] w-px bg-sand/10 md:left-1/2 md:-translate-x-1/2"
          />
          <motion.div
            aria-hidden="true"
            style={{ scaleY: progress }}
            className="absolute top-1 bottom-1 left-[13px] w-px origin-top bg-gradient-to-b from-bronze via-bronze to-bronze/40 md:left-1/2 md:-translate-x-1/2"
          />

          <ol ref={listRef} className="space-y-14 md:space-y-24">
            {careerMilestones.map((item, index) => {
              const left = index % 2 === 0;
              return (
                <Reveal
                  as="li"
                  key={item.role}
                  className="relative pl-12 md:grid md:grid-cols-2 md:gap-20 md:pl-0"
                >
                  {/* Node */}
                  <span
                    aria-hidden="true"
                    className="absolute top-2 left-[13px] size-[11px] -translate-x-1/2 rounded-full border-2 border-bronze bg-espresso md:left-1/2"
                  />

                  <div
                    className={
                      left ? "md:col-start-1 md:pr-2" : "md:col-start-2 md:pl-2"
                    }
                  >
                    {item.image && (
                      <div className="mb-6 overflow-hidden rounded-xl border border-sand/10">
                        <SmartImage
                          src={item.image}
                          alt={item.imageAlt ?? "Demo timeline image"}
                          className="aspect-[16/10] w-full object-cover transition-transform duration-700 hover:scale-[1.04]"
                        />
                      </div>
                    )}
                    {isDemo && <DemoTag />}
                    <p className="mt-4 text-xs font-bold tracking-[0.24em] text-bronze uppercase">
                      {item.period}
                    </p>
                    <h3 className="mt-3 font-display text-2xl text-sand md:text-3xl">
                      {item.role}
                    </h3>
                    <p className="mt-1.5 text-sm font-semibold text-sand/60">
                      {item.organisation}
                    </p>
                    <p className="mt-4 max-w-xl text-sm leading-relaxed text-sand/70 md:text-base">
                      {item.summary}
                    </p>
                    <ul className="mt-5 space-y-2.5">
                      {item.highlights.map((highlight) => (
                        <li
                          key={highlight}
                          className="flex items-start gap-3 text-sm text-sand/60"
                        >
                          <Check
                            aria-hidden="true"
                            className="mt-0.5 size-4 shrink-0 text-bronze"
                            strokeWidth={2}
                          />
                          {highlight}
                        </li>
                      ))}
                    </ul>
                  </div>
                </Reveal>
              );
            })}
          </ol>
        </div>}

        {isDemo && (
          <Reveal className="mt-16 max-w-xl">
            <p className="text-xs leading-relaxed text-charcoal">
              All timeline entries are demo placeholders. No verified employment
              history is shown; real milestones will be added after Sir Enjoy
              approves the concept.
            </p>
          </Reveal>
        )}
      </div>
    </section>
  );
}
