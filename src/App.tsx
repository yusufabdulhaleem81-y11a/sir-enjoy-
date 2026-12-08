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

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      {/* Skip link for keyboard users */}
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-full focus:bg-bronze focus:px-5 focus:py-3 focus:text-sm focus:font-bold focus:text-espresso"
      >
        Skip to content
      </a>

      <div className="grain relative min-h-svh bg-espresso text-sand">
        <Navbar />
        <main id="main">
          <Hero />
          <About />
          <Career />
          <Ventures />
          <Achievements />
          <Media />
          <Contact />
        </main>
        <Footer />
      </div>
    </MotionConfig>
  );
}
