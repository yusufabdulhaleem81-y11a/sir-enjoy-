# DESIGN PRD — Sir Enjoy Portfolio

**Design direction:** FUTURISTIC EXECUTIVE LUXURY — futuristic technology
sensibility fused with executive luxury, cinematic presentation and
masculine editorial design.

---

## 1. Brand identity

- **Persona:** credible, ambitious, sophisticated technology executive.
- **Mood:** modern, powerful, calm confidence — not neon, not cyberpunk,
  not generic corporate.
- **Logo:** text wordmark `SIR ENJOY` (Playfair Display, wide tracking)
  with an `SE` monogram tile; matches `public/favicon.svg`.

## 2. Colour palette (approved, applied as Tailwind tokens)

| Colour | Hex | Token | Usage |
|---|---|---|---|
| Dark Espresso | `#1A120E` | `bg-espresso` | Primary page background |
| Deep Walnut | `#3A2418` | `bg-walnut/…` | Secondary surfaces, cards, bands |
| Earth Brown | `#6B4A2E` | `earth` | Supporting accents (reserved) |
| Muted Bronze | `#A88462` | `text-bronze` etc. | Highlights, CTAs, eyebrows, icons — used selectively |
| Warm Sand | `#D5C4AE` | `text-sand` etc. | Primary text + light contrast |
| Charcoal Grey | `#4A4A46` | `text-charcoal` | Secondary/neutral text, fine print |

Rules: Espresso/Walnut dominate; Sand carries editorial contrast; Bronze is
rationed to interactive + emphasis moments. Alpha variants (e.g. `sand/70`,
`bronze/15`) create depth without introducing new hues. Selection colour and
focus rings derive from Bronze.

## 3. Typography

| Role | Font | Notes |
|---|---|---|
| Display/headings | **Playfair Display** | Oversized hero (clamp 3.1–6.75 rem), section titles (clamp 2.25–4 rem), card titles; italics for emphasis lines |
| Body/UI | **Manrope** | 300–800; body 15–18 px; eyebrows/labels uppercase with 0.18–0.32 em tracking |

Hierarchy: one `h1` (hero), one `h2` per section, `h3`/`h4` within.
Long-form measure capped (`max-w-xl`/`max-w-2xl`).

## 4. Layout principles

- 12-column editorial grids (7/5 hero, 5/7 about) on a `max-w-7xl`
  container with 24–40 px gutters.
- Section rhythm: `py-24` mobile → `py-36` desktop; alternating walnut-tint
  bands (`Career`, `Achievements`, `Contact`) create pacing.
- Imagery in rounded-24 frames with hairline borders, offset bronze outline
  frames and corner accents — framing is part of the identity.
- Fine-print layer (`text-charcoal`) carries demo disclaimers without
  disturbing the composition.

## 5. Component design

- **Buttons:** pill-shaped; Primary = Bronze fill → Sand on hover with
  soft glow shadow; Outline = hairline border → Bronze; Ghost = text link.
  Arrow icons translate diagonally on hover.
- **Cards:** walnut/espresso surfaces, `sand/10` hairline borders, hover
  border-bronze, image zoom ≤ 1.05 with 700 ms ease.
- **SectionHeading:** tracked uppercase eyebrow with hairline dash, masked
  display title reveal, optional lead paragraph.
- **DemoTag:** bronze-outlined chip (Info icon) marking placeholder
  entities — a deliberate part of the design language for honesty.
- **Icons:** Lucide React, stroke ~1.5–2, consistent sizing inside
  circular bronze-tinted badges; one custom X (Twitter) inline SVG glyph.

## 6. Animation philosophy

**Kinetic typography + cinematic image reveals.** Motion attracts attention
and builds hierarchy; it never blocks content or harms performance.

- Signature easing `cubic-bezier(0.22, 1, 0.36, 1)` (fast start, long settle).
- Hero choreography: nav slide-down → badge → masked headline lines
  (staggered) → intro → CTAs → traits, with portrait mask reveal + slow
  zoom (1.16 → 1) and gentle scroll parallax.
- Scroll: `whileInView` once-only reveals (fade-up), scroll-spy nav pill
  (`layoutId`), scroll-driven timeline progress line (spring-smoothed).
- Micro: hover states 300–500 ms, image scale, arrow nudges, looping
  scroll-cue line.
- Constraints: no GSAP/Three.js (not needed), transforms/opacity only,
  `MotionConfig reducedMotion="user"` + CSS `prefers-reduced-motion`
  guards disable motion for sensitive users.

## 7. Responsive design rules

- Breakpoints via Tailwind defaults; key shifts: nav collapses `lg`,
  hero/about grids stack below `lg`, timeline alternates only `md+`
  (single rail on mobile), card grids collapse progressively
  (`sm:2 → lg:3`, venture grid `md:2`).
- Fluid type via `clamp()`; `overflow-x: clip` on body; images
  `object-cover` with fixed aspect ratios to prevent layout shift.
- Touch targets ≥ 44 px (menu button 44, social buttons 40+ with spacing).

## 8. Accessibility requirements

Semantic landmarks/heading order, skip link, `aria-current` nav state,
`aria-expanded/controls` + `role="dialog"` mobile menu, Escape-to-close,
body-scroll lock, visible 2 px Bronze focus rings, descriptive alt text
(labelled as demo imagery), AA-checked body contrast (Sand #D5C4AE on
Espresso ≈ 10.9:1), reduced-motion support.

## 9. Image direction

Professional executive photography, architecture, office environments,
conference/press imagery — warm, dark, cinematic tones that sit inside the
palette. All current images are Unsplash demo stand-ins, captioned as such;
every image has alt text and a graceful SVG fallback.
