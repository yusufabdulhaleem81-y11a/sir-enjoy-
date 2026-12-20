import { BadgeCheck, Flag, Medal, Trophy } from "lucide-react";
import { usePortfolio } from "../../content/PortfolioProvider";
import type { AchievementCategory } from "../../types/content";
import { SectionHeading } from "../../components/SectionHeading/SectionHeading";
import { Reveal } from "../../components/Reveal/Reveal";
import { DemoTag } from "../../components/ui/DemoTag";
import { ContentPlaceholder } from "../../components/ui/ContentPlaceholder";

const categoryIcon: Record<AchievementCategory, typeof Trophy> = {
  Award: Trophy,
  Certification: BadgeCheck,
  Milestone: Flag,
  Recognition: Medal,
};

export function Achievements() {
  const { content } = usePortfolio();
  const achievements = content.achievements;
  const isDemo = content.settings.demoBannerEnabled;
  return (
    <section
      id="achievements"
      aria-label="Achievements and recognition"
      className="relative border-y border-sand/5 bg-walnut/15 py-24 md:py-36"
    >
      <div className="site-container">
        <SectionHeading
          eyebrow="Achievements & Recognition"
          lines={["Recognition &", "milestones."]}
          description={isDemo
            ? "Awards, certifications, milestones and honours. This section demonstrates the treatment — every entry is a labelled placeholder."
            : "Awards, certifications, milestones and honours."}
        />

        {isDemo && (
          <Reveal className="mt-8">
            <p className="max-w-2xl border-l-2 border-bronze/40 pl-4 text-xs leading-relaxed text-charcoal">
              Numerical counters are intentionally omitted from this concept.
              Statistics and figures will only appear once actual, verified
              numbers are supplied.
            </p>
          </Reveal>
        )}

        {achievements.length === 0 ? (
          <ContentPlaceholder
            title="Recognition details pending verification"
            description="Awards, certifications and milestones will be added when their details are confirmed."
          />
        ) : (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {achievements.map((item, index) => {
              const Icon = categoryIcon[item.category];
              return (
                <Reveal key={item.title} delay={(index % 3) * 0.08} className="h-full">
                  <article className="flex h-full flex-col rounded-2xl border border-sand/10 bg-espresso/60 p-7 transition-colors duration-500 hover:border-bronze/40">
                  <div className="flex items-center justify-between gap-3">
                    <span
                      aria-hidden="true"
                      className="grid size-12 place-items-center rounded-full border border-bronze/30 bg-bronze/10 text-bronze"
                    >
                      <Icon className="size-5" strokeWidth={1.5} />
                    </span>
                    {isDemo && <DemoTag label="Demo" className="mt-1" />}
                  </div>

                  <p className="mt-6 text-[10px] font-bold tracking-[0.24em] text-bronze uppercase">
                    {item.category}
                  </p>
                  <h3 className="mt-2.5 font-display text-xl leading-snug text-sand">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs font-semibold text-sand/55">
                    {item.organisation} · {item.period}
                  </p>
                  <p className="mt-4 flex-1 text-sm leading-relaxed text-sand/65">
                    {item.description}
                  </p>
                  </article>
                </Reveal>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
