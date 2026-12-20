import { ArrowUpRight } from "lucide-react";
import { usePortfolio } from "../../content/PortfolioProvider";
import { SectionHeading } from "../../components/SectionHeading/SectionHeading";
import { Reveal } from "../../components/Reveal/Reveal";
import { DemoTag } from "../../components/ui/DemoTag";
import { SmartImage } from "../../components/ui/SmartImage";
import type { MediaItem } from "../../types/content";
import { ContentPlaceholder } from "../../components/ui/ContentPlaceholder";

function CategoryChip({ category }: { category: MediaItem["category"] }) {
  return (
    <span className="rounded-full border border-sand/20 bg-espresso/70 px-3 py-1.5 text-[10px] font-bold tracking-[0.18em] text-sand uppercase backdrop-blur-sm">
      {category}
    </span>
  );
}

function ExternalLink({ url, title, isDemo }: { url?: string; title: string; isDemo: boolean }) {
  if (!url) {
    return <span className="text-xs text-charcoal">Link to be added</span>;
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="group/link inline-flex items-center gap-2 text-sm font-bold text-bronze transition-colors hover:text-sand"
      aria-label={`${title}${isDemo ? " — placeholder external link" : ""}`}
    >
      Read the feature
      <ArrowUpRight
        aria-hidden="true"
        className="size-4 transition-transform duration-300 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"
      />
    </a>
  );
}

export function Media() {
  const { content } = usePortfolio();
  const mediaItems = content.media;
  const isDemo = content.settings.demoBannerEnabled;
  const featured = mediaItems.find((item) => item.featured);
  const rest = mediaItems.filter((item) => !item.featured);

  return (
    <section
      id="media"
      aria-label="Media and publications"
      className="py-24 md:py-36"
    >
      <div className="site-container">
        <SectionHeading
          eyebrow="Media & Publications"
          lines={["Media &", "publications."]}
          description={isDemo
            ? "Interviews, articles, publications, speaking engagements and press features. Every item below is a labelled demo entry with a placeholder link."
            : "Selected interviews, publications and public appearances."}
        />

        {mediaItems.length === 0 ? (
          <ContentPlaceholder
            title="Public appearances pending verification"
            description="Confirmed interviews, publications and speaking engagements will be added here."
          />
        ) : (
          <>
            {/* Featured item */}
            {featured && (
              <Reveal className="mt-16 md:mt-20">
                <article className="group grid overflow-hidden rounded-2xl border border-sand/10 bg-walnut/40 transition-colors duration-500 hover:border-bronze/40 lg:grid-cols-2">
              <div className="relative overflow-hidden">
                <SmartImage
                  src={featured.image}
                  alt={featured.imageAlt}
                  className="aspect-[16/10] h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04] lg:aspect-auto"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-walnut/70 via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-walnut/30"
                />
              </div>
              <div className="flex flex-col justify-center p-8 md:p-10">
                <div className="flex items-center gap-3">
                  <CategoryChip category={featured.category} />
                  {isDemo && <DemoTag label="Demo" />}
                </div>
                <h3 className="mt-6 font-display text-3xl leading-tight text-sand md:text-4xl">
                  {featured.title}
                </h3>
                <p className="mt-3 text-xs font-bold tracking-[0.2em] text-bronze uppercase">
                  {featured.outlet} · {featured.date}
                </p>
                <p className="mt-5 max-w-lg text-sm leading-relaxed text-sand/70 md:text-base">
                  {featured.description}
                </p>
                <div className="mt-7">
                  <ExternalLink url={featured.url} title={featured.title} isDemo={isDemo} />
                </div>
              </div>
                </article>
              </Reveal>
            )}

            {/* Remaining items */}
            <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((item, index) => (
                <Reveal key={item.title} delay={(index % 3) * 0.08} className="h-full">
                  <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-sand/10 bg-espresso/60 transition-colors duration-500 hover:border-bronze/40">
                <div className="relative overflow-hidden">
                  <SmartImage
                    src={item.image}
                    alt={item.imageAlt}
                    className="aspect-[16/10] w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-espresso/80 via-transparent to-transparent"
                  />
                  <div className="absolute top-4 left-4">
                    <CategoryChip category={item.category} />
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <h3 className="font-display text-xl leading-snug text-sand">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-[11px] font-bold tracking-[0.18em] text-bronze uppercase">
                    {item.outlet} · {item.date}
                  </p>
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-sand/65">
                    {item.description}
                  </p>
                  <div className="mt-5 border-t border-sand/10 pt-4">
                    <ExternalLink url={item.url} title={item.title} isDemo={isDemo} />
                  </div>
                </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
