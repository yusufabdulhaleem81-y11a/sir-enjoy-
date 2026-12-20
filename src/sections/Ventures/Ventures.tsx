import { ArrowUpRight } from "lucide-react";
import { usePortfolio } from "../../content/PortfolioProvider";
import { SectionHeading } from "../../components/SectionHeading/SectionHeading";
import { Reveal } from "../../components/Reveal/Reveal";
import { DemoTag } from "../../components/ui/DemoTag";
import { SmartImage } from "../../components/ui/SmartImage";
import { ContentPlaceholder } from "../../components/ui/ContentPlaceholder";

export function Ventures() {
  const { content } = usePortfolio();
  const ventures = content.ventures;
  const isDemo = content.settings.demoBannerEnabled;
  return (
    <section
      id="ventures"
      aria-label="Ventures and businesses"
      className="py-24 md:py-36"
    >
      <div className="site-container">
        <SectionHeading
          eyebrow="Ventures & Businesses"
          lines={["Business &", "ventures."]}
          description={isDemo
            ? "Businesses, ventures and initiatives associated with Sir Enjoy. The cards below are labelled demo entries showing how each venture will be presented."
            : "Businesses, ventures and initiatives associated with Sir Enjoy."}
        />

        {ventures.length === 0 ? (
          <ContentPlaceholder
            title="Business information pending verification"
            description="Confirmed companies, roles and initiatives will be presented here once the details are approved."
          />
        ) : (
          <div className="mt-16 grid gap-8 md:mt-20 md:grid-cols-2">
            {ventures.map((venture, index) => (
              <Reveal key={venture.name} delay={(index % 2) * 0.1} className="h-full">
                <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-sand/10 bg-walnut/40 transition-colors duration-500 hover:border-bronze/40">
                <div className="relative overflow-hidden">
                  <SmartImage
                    src={venture.image}
                    alt={venture.imageAlt}
                    className="aspect-[16/10] w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-walnut via-walnut/20 to-transparent"
                  />
                  <span className="absolute top-4 left-4 rounded-full border border-sand/20 bg-espresso/70 px-3 py-1.5 text-[10px] font-bold tracking-[0.18em] text-sand uppercase backdrop-blur-sm">
                    {venture.sector}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-7">
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="font-display text-2xl text-sand">
                      {venture.name}
                    </h3>
                    {isDemo && <DemoTag label="Demo" className="mt-1 shrink-0" />}
                  </div>
                  <p className="mt-1.5 text-xs font-bold tracking-[0.2em] text-bronze uppercase">
                    {venture.role}
                  </p>
                  <p className="mt-4 flex-1 text-sm leading-relaxed text-sand/70">
                    {venture.description}
                  </p>

                  <div className="mt-6 border-t border-sand/10 pt-4">
                    {venture.website ? (
                      <a
                        href={venture.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group/link inline-flex items-center gap-2 text-sm font-bold text-bronze transition-colors hover:text-sand"
                      >
                        Visit website
                        <ArrowUpRight
                          aria-hidden="true"
                          className="size-4 transition-transform duration-300 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"
                        />
                        <span className="sr-only">
                          {isDemo ? ` — placeholder link for demo venture ${venture.name}` : ` — ${venture.name}`}
                        </span>
                      </a>
                    ) : (
                      <span className="text-xs text-charcoal">
                        Website link to be added
                      </span>
                    )}
                  </div>
                </div>
                </article>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
