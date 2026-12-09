import { Compass, Gem, Landmark, Quote, Users } from "lucide-react";
import { usePortfolio } from "../../content/PortfolioProvider";
import { SectionHeading } from "../../components/SectionHeading/SectionHeading";
import { Reveal } from "../../components/Reveal/Reveal";
import { SmartImage } from "../../components/ui/SmartImage";
import { DemoTag } from "../../components/ui/DemoTag";

const valueIcons = [Compass, Users, Gem, Landmark];

export function About() {
  const { content } = usePortfolio();
  const { profile } = content;
  return (
    <section id="about" aria-label="About" className="relative py-24 md:py-36">
      <div className="site-container grid gap-14 lg:grid-cols-12 lg:gap-16">
        {/* Supporting portrait — sticky on desktop */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-28">
            <Reveal className="relative">
              <div
                aria-hidden="true"
                className="absolute -inset-3 rounded-[30px] border border-bronze/20"
              />
              <div
                aria-hidden="true"
                className="absolute -bottom-4 -left-4 size-16 rounded-bl-[30px] border-b-2 border-l-2 border-bronze/70"
              />
              <div className="relative overflow-hidden rounded-[24px] border border-sand/10">
                <SmartImage
                  src={profile.portraitUrl}
                  alt={profile.portraitAlt}
                  className="aspect-[5/6] w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-espresso/70 via-transparent to-transparent"
                />
              </div>
              {content.settings.demoBannerEnabled && (
                <p className="mt-4 text-[10px] font-bold tracking-[0.2em] text-charcoal uppercase">
                  Demo portrait — stock photography, not Sir Enjoy
                </p>
              )}
            </Reveal>
          </div>
        </div>

        {/* Editorial copy */}
        <div className="lg:col-span-7">
          <SectionHeading eyebrow="About" lines={profile.aboutHeading} />

          <div className="mt-10 space-y-6">
            {profile.aboutIntro.map((paragraph, index) => (
              <Reveal key={paragraph} delay={index * 0.08}>
                <p className="max-w-2xl text-base leading-relaxed text-sand/70 md:text-lg">
                  {paragraph}
                </p>
              </Reveal>
            ))}
          </div>

          {/* Personal philosophy */}
          <Reveal className="relative mt-12">
            <Quote
              aria-hidden="true"
              className="absolute -top-3 -left-1 size-8 -scale-x-100 text-bronze/40"
            />
            <blockquote className="border-l-2 border-bronze/60 pl-8">
              <p className="font-display text-2xl leading-snug text-sand/90 italic md:text-[1.75rem]">
                {profile.philosophy}
              </p>
              <footer className="mt-4 text-xs font-bold tracking-[0.24em] text-bronze uppercase">
                {profile.name}{content.settings.demoBannerEnabled ? " — placeholder philosophy" : ""}
              </footer>
            </blockquote>
          </Reveal>

          {/* Professional values */}
          <div className="mt-14">
            <Reveal>
              <h3 className="text-xs font-bold tracking-[0.28em] text-bronze uppercase">
                Professional values
              </h3>
            </Reveal>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {profile.values.map((value, index) => {
                const Icon = valueIcons[index % valueIcons.length];
                return (
                  <Reveal key={value.title} delay={index * 0.07}>
                    <div className="h-full rounded-2xl border border-sand/10 bg-walnut/40 p-6 transition-colors duration-500 hover:border-bronze/40">
                      <span
                        aria-hidden="true"
                        className="grid size-11 place-items-center rounded-full border border-bronze/30 text-bronze"
                      >
                        <Icon className="size-5" strokeWidth={1.5} />
                      </span>
                      <h4 className="mt-5 font-display text-lg text-sand">
                        {value.title}
                      </h4>
                      <p className="mt-2 text-sm leading-relaxed text-sand/65">
                        {value.description}
                      </p>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>

          {/* Leadership approach */}
          <div className="mt-14">
            <Reveal>
              <h3 className="text-xs font-bold tracking-[0.28em] text-bronze uppercase">
                Leadership approach
              </h3>
            </Reveal>
            <ol className="mt-6">
              {profile.approach.map((step, index) => (
                <Reveal
                  as="li"
                  key={step.step}
                  delay={index * 0.07}
                  className="flex gap-6 border-t border-sand/10 py-6"
                >
                  <span
                    aria-hidden="true"
                    className="font-display text-3xl text-bronze/50"
                  >
                    {step.step}
                  </span>
                  <div>
                    <h4 className="font-display text-xl text-sand">
                      {step.title}
                    </h4>
                    <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-sand/65">
                      {step.description}
                    </p>
                  </div>
                </Reveal>
              ))}
            </ol>
          </div>

          {content.settings.demoBannerEnabled && (
            <Reveal className="mt-12">
              <DemoTag label="Demo copy" />
              <p className="mt-3 text-xs leading-relaxed text-charcoal">
                Biography, philosophy, values and approach are placeholder copy
                prepared for this concept presentation. Nothing here states a
                verified fact about Sir Enjoy.
              </p>
            </Reveal>
          )}
        </div>
      </div>
    </section>
  );
}
