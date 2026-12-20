import { ArrowUp } from "lucide-react";
import { scrollToTop } from "../../hooks/useSmoothScrollTo";
import { SocialIcon } from "../ui/SocialIcon";
import { usePortfolio } from "../../content/PortfolioProvider";

export function Footer() {
  const { content } = usePortfolio();
  const { contact, profile } = content;
  const navLinks = [
    { id: "about", label: "About" },
    { id: "career", label: "Career Journey" },
    { id: "ventures", label: "Ventures & Businesses" },
    { id: "achievements", label: "Achievements" },
    { id: "media", label: "Media & Publications" },
    { id: "contact", label: "Contact" },
  ].filter((link) => content.settings.sections[link.id as keyof typeof content.settings.sections]);
  const socials = contact.socials.filter((social) => !social.placeholder);
  const contactEmail = contact.email.trim() && !contact.email.toLowerCase().endsWith(".example")
    ? contact.email
    : "";
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-bronze/15 bg-walnut/25">
      <div className="site-container py-14 md:py-16">
        <div className="grid gap-12 md:grid-cols-12">
          {/* Brand */}
          <div className="md:col-span-5">
            <p className="font-display text-xl tracking-[0.28em] text-sand">
              {profile.wordmark}
            </p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-sand/60">
              {profile.role} portfolio.
            </p>
            <ul className="mt-6 flex items-center gap-3" aria-label="Social media">
              {socials.map((social) => (
                <li key={social.icon}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    className="grid size-10 place-items-center rounded-full border border-sand/15 text-sand/70 transition-colors hover:border-bronze hover:text-bronze"
                  >
                    <SocialIcon platform={social.icon} />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Navigation */}
          <nav aria-label="Footer" className="md:col-span-3">
            <p className="text-xs font-bold tracking-[0.28em] text-bronze uppercase">
              Navigate
            </p>
            <ul className="mt-5 space-y-3">
              {navLinks.map((link) => (
                <li key={link.id}>
                  <a
                    href={`#${link.id}`}
                    className="text-sm text-sand/65 transition-colors hover:text-bronze"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* Contact */}
          <div className="md:col-span-4">
            <p className="text-xs font-bold tracking-[0.28em] text-bronze uppercase">
              Contact
            </p>
            {contactEmail ? (
              <a
                href={`mailto:${contactEmail}?subject=${encodeURIComponent(contact.emailSubject)}`}
                className="mt-5 block text-sm break-all text-sand/65 transition-colors hover:text-bronze"
              >
                {contactEmail}
              </a>
            ) : (
              <a href="#contact" className="mt-5 block text-sm text-sand/65 transition-colors hover:text-bronze">
                Use the contact form
              </a>
            )}
            {content.settings.demoBannerEnabled && (
              <p className="mt-3 text-xs leading-relaxed text-charcoal">
                Placeholder address — verified contact details will replace it
                after approval.
              </p>
            )}
          </div>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-6 border-t border-sand/10 pt-8 sm:flex-row sm:items-center">
          <p className="text-xs text-sand/50">
            © {year} {profile.name}{content.settings.demoBannerEnabled ? ". Concept demo website — all content is placeholder pending verification." : "."}
          </p>
          <button
            type="button"
            onClick={scrollToTop}
            aria-label="Back to top"
            className="group inline-flex items-center gap-3 rounded-full border border-sand/15 py-2 pr-5 pl-4 text-xs font-bold tracking-[0.2em] text-sand/70 uppercase transition-colors hover:border-bronze hover:text-bronze"
          >
            <ArrowUp
              aria-hidden="true"
              className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5"
            />
            Top
          </button>
        </div>
      </div>
    </footer>
  );
}
