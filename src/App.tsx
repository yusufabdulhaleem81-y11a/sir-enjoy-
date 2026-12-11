import { MotionConfig } from "motion/react";
import { Navbar } from "./components/Navbar/Navbar";
import { Footer } from "./components/Footer/Footer";
import { Hero } from "./sections/Hero/Hero";
import { About } from "./sections/About/About";
import { Career } from "./sections/Career/Career";
import { Ventures } from "./sections/Ventures/Ventures";
import { Achievements } from "./sections/Achievements/Achievements";
import { Media } from "./sections/Media/Media";
import { Contact } from "./sections/Contact/Contact";
import { PortfolioProvider, usePortfolio } from "./content/PortfolioProvider";
import { useEffect } from "react";

function PortfolioSite() {
  const { content, loading, offline } = usePortfolio();
  const sections = content.settings.sections;
  useEffect(() => {
    document.title = content.settings.seoTitle;
    const description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (description) description.content = content.settings.seoDescription;
  }, [content.settings.seoDescription, content.settings.seoTitle]);

  if (loading) {
    return (
      <main className="grid min-h-svh place-items-center bg-espresso px-6 text-center text-sand">
        <p role="status">Loading portfolio...</p>
      </main>
    );
  }

  if (offline) {
    return (
      <main className="grid min-h-svh place-items-center bg-espresso px-6 text-center text-sand">
        <div>
          <h1 className="font-serif text-3xl">Portfolio temporarily unavailable</h1>
          <p className="mt-3 text-sm text-sand/70">Live portfolio data could not be loaded. Please try again later.</p>
        </div>
      </main>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-full focus:bg-bronze focus:px-5 focus:py-3 focus:text-sm focus:font-bold focus:text-espresso"
      >
        Skip to content
      </a>

      <div className="grain relative min-h-svh bg-espresso text-sand">
        {content.settings.demoBannerEnabled && (
          <p className="border-b border-bronze/20 bg-walnut px-4 py-2 text-center text-xs text-sand/75">
            {content.settings.demoBannerText}
          </p>
        )}
        <Navbar />
        <main id="main">
          {sections.home && <Hero />}
          {sections.about && <About />}
          {sections.career && <Career />}
          {sections.ventures && <Ventures />}
          {sections.achievements && <Achievements />}
          {sections.media && <Media />}
          {sections.contact && <Contact />}
        </main>
        {sections.footer && <Footer />}
      </div>
    </MotionConfig>
  );
}

export default function App() {
  return (
    <PortfolioProvider>
      <PortfolioSite />
    </PortfolioProvider>
  );
}
