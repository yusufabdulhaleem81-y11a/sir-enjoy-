import { Mail, Mic, Newspaper, Users } from "lucide-react";
import { contact, socials } from "../../data/contact";
import { SectionHeading } from "../../components/SectionHeading/SectionHeading";
import { Reveal } from "../../components/Reveal/Reveal";
import { Button } from "../../components/Buttons/Button";
import { SocialIcon } from "../../components/ui/SocialIcon";

const enquiryTypes = [
  { icon: Mic, label: "Speaking engagements" },
  { icon: Users, label: "Advisory & boards" },
  { icon: Newspaper, label: "Press & interviews" },
];

export function Contact() {
  return (
    <section
      id="contact"
      aria-label="Contact"
      className="relative overflow-hidden border-t border-sand/5 bg-walnut/15 py-24 md:py-36"
    >
      {/* Ambient glow */}
      <div
        aria-hidden="true"
        className="absolute top-1/3 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-bronze/10 blur-[140px]"
      />

      <div className="site-container relative z-10">
        <SectionHeading
          eyebrow="Contact"
          lines={contact.heading}
          align="center"
        />

        <Reveal className="mt-8">
          <p className="mx-auto max-w-2xl text-center text-base leading-relaxed text-sand/70 md:text-lg">
            {contact.invitation}
          </p>
        </Reveal>

        <Reveal delay={0.12}>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Button
              href={`mailto:${contact.email}?subject=${encodeURIComponent(contact.emailSubject)}`}
              ariaLabel={`Email ${contact.email} (placeholder address)`}
            >
              <Mail aria-hidden="true" className="size-4" />
              Email directly
            </Button>
            <Button
              href={socials[0].href}
              variant="outline"
              external
              ariaLabel="LinkedIn (placeholder link)"
            >
              Connect on LinkedIn
            </Button>
          </div>
        </Reveal>

        {/* Enquiry types */}
        <div className="mx-auto mt-16 grid max-w-3xl gap-4 sm:grid-cols-3">
          {enquiryTypes.map((item, index) => (
            <Reveal key={item.label} delay={index * 0.08}>
              <div className="flex flex-col items-center gap-4 rounded-2xl border border-sand/10 bg-espresso/50 px-6 py-7 text-center">
                <span
                  aria-hidden="true"
                  className="grid size-12 place-items-center rounded-full border border-bronze/30 text-bronze"
                >
                  <item.icon className="size-5" strokeWidth={1.5} />
                </span>
                <p className="text-sm font-bold tracking-wide text-sand/80">
                  {item.label}
                </p>
              </div>
            </Reveal>
          ))}
        </div>

        {/* Social row */}
        <Reveal className="mt-12">
          <ul className="flex items-center justify-center gap-3" aria-label="Social media">
            {socials.map((social) => (
              <li key={social.icon}>
                <a
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${social.label} (placeholder link)`}
                  className="grid size-12 place-items-center rounded-full border border-sand/15 text-sand/70 transition-all duration-300 hover:border-bronze hover:text-bronze"
                >
                  <SocialIcon platform={social.icon} className="size-5" />
                </a>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal className="mt-14">
          <p className="mx-auto max-w-2xl text-center text-xs leading-relaxed text-charcoal">
            {contact.note}
          </p>
        </Reveal>
      </div>
    </section>
  );
}
