import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { navLinks, navSectionIds } from "../../data/navigation";
import { useActiveSection } from "../../hooks/useActiveSection";
import { EASE_CINEMATIC } from "../../animations/variants";
import { SocialIcon } from "../ui/SocialIcon";
import { usePortfolio } from "../../content/PortfolioProvider";

const FOCUSABLE = 'a[href], button:not([disabled])';

export function Navbar() {
  const { content } = usePortfolio();
  const socials = content.contact.socials.filter((social) => !social.placeholder);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const active = useActiveSection(navSectionIds);
  const burgerRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  // Compact, blurred navigation surface once the reader scrolls.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Mobile menu: lock body scroll, close on Escape, trap Tab inside the
  // dialog and hand focus back to the menu button when it closes.
  useEffect(() => {
    if (!open) return;
    const burger = burgerRef.current;
    const opener = burger;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        return;
      }
      const dialog = dialogRef.current;
      if (event.key !== "Tab" || !dialog) return;

      const focusable = dialog.querySelectorAll<HTMLElement>(FOCUSABLE);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const current = document.activeElement;
      const outside = !dialog.contains(current);

      if (event.shiftKey && (current === first || outside)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (current === last || outside)) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKey);
    const desktop = window.matchMedia("(min-width: 1024px)");
    const onBreakpoint = (event: MediaQueryListEvent) => {
      if (event.matches) setOpen(false);
    };
    desktop.addEventListener("change", onBreakpoint);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onBreakpoint);
      if (opener?.isConnected) opener.focus({ preventScroll: true });
      else burger?.focus();
    };
  }, [open]);

  return (
    <motion.header
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.9, ease: EASE_CINEMATIC, delay: 0.2 }}
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-500 ${
        scrolled
          ? "border-b border-bronze/15 bg-espresso/85 backdrop-blur-md"
          : "border-b border-transparent bg-transparent"
      }`}
    >
      <nav
        aria-label="Primary"
        className="site-container flex h-20 items-center justify-between gap-6"
      >
        {/* Wordmark */}
        <a
          href="#home"
          className="group flex shrink-0 items-center gap-3"
          aria-label="Sir Enjoy — back to top"
        >
          <span className="grid size-9 place-items-center rounded-lg border border-bronze/40 bg-walnut/70 font-display text-sm font-semibold text-sand transition-colors duration-300 group-hover:border-bronze">
            SE
          </span>
          <span className="font-display text-base tracking-[0.28em] text-sand">
            SIR&nbsp;ENJOY
          </span>
        </a>

        {/* Desktop links */}
        <ul className="hidden items-center lg:flex">
          {navLinks.filter((link) => content.settings.sections[link.id]).map((link) => {
            const isActive = active === link.id;
            return (
              <li key={link.id}>
                <a
                  href={`#${link.id}`}
                  aria-current={isActive ? "true" : undefined}
                  className={`relative block rounded-full px-4 py-2 text-[13px] font-semibold tracking-wide transition-colors duration-300 ${
                    isActive ? "text-bronze" : "text-sand/65 hover:text-sand"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-pill"
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full border border-bronze/25 bg-bronze/10"
                      transition={{ duration: 0.45, ease: EASE_CINEMATIC }}
                    />
                  )}
                  <span className="relative">{link.label}</span>
                </a>
              </li>
            );
          })}
        </ul>

        <div className="hidden lg:block">
          <a
            href="#contact"
            className="group inline-flex items-center gap-2 rounded-full bg-bronze px-5 py-2.5 text-[13px] font-bold text-espresso transition-all duration-300 hover:bg-sand active:scale-[0.98]"
          >
            Let&apos;s talk
            <ArrowUpRight
              aria-hidden="true"
              className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </a>
        </div>

        {/* Mobile toggle */}
        <button
          ref={burgerRef}
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label="Open navigation menu"
          className="grid size-11 place-items-center rounded-full border border-sand/20 text-sand transition-colors duration-300 hover:border-bronze hover:text-bronze lg:hidden"
        >
          <Menu aria-hidden="true" className="size-5" />
        </button>
      </nav>

      {/* Mobile menu overlay */}
      <AnimatePresence>
        {open && (
          <motion.div
            ref={dialogRef}
            id="mobile-menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="fixed inset-0 z-50 flex h-svh flex-col bg-espresso/97 backdrop-blur-xl lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
          >
            <div className="site-container flex h-20 shrink-0 items-center justify-between">
              <span className="font-display text-base tracking-[0.28em] text-sand">
                SIR&nbsp;ENJOY
              </span>
              <button
              ref={closeButtonRef}
              type="button"
              onClick={() => setOpen(false)}
                aria-label="Close navigation menu"
                className="grid size-11 place-items-center rounded-full border border-sand/20 text-sand transition-colors hover:border-bronze hover:text-bronze"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>

            <motion.ul
              initial="hidden"
              animate="visible"
              variants={{
                hidden: {},
                visible: { transition: { staggerChildren: 0.06, delayChildren: 0.12 } },
              }}
              className="site-container flex flex-1 flex-col justify-center gap-2 pb-16"
            >
              {navLinks.filter((link) => content.settings.sections[link.id]).map((link) => (
                <motion.li
                  key={link.id}
                  variants={{
                    hidden: { opacity: 0, y: 24 },
                    visible: {
                      opacity: 1,
                      y: 0,
                      transition: { duration: 0.55, ease: EASE_CINEMATIC },
                    },
                  }}
                >
                  <a
                    href={`#${link.id}`}
                    onClick={() => setOpen(false)}
                    className={`group flex items-baseline gap-4 border-b border-sand/10 py-4 font-display text-4xl font-medium transition-colors ${
                      active === link.id ? "text-bronze" : "text-sand hover:text-bronze"
                    }`}
                  >
                    <span className="text-xs font-bold tracking-[0.2em] text-bronze/60">
                      {String(navLinks.filter((item) => content.settings.sections[item.id]).indexOf(link) + 1).padStart(2, "0")}
                    </span>
                    {link.label}
                  </a>
                </motion.li>
              ))}
            </motion.ul>

            <div className="site-container flex items-center justify-between pb-10">
              <ul className="flex items-center gap-3" aria-label="Social media">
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
              {content.settings.demoBannerEnabled && (
                <span className="text-[10px] font-bold tracking-[0.2em] text-charcoal uppercase">
                  Concept demo
                </span>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
