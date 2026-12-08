# TECHNICAL PRD — Sir Enjoy Portfolio

## 1. Technology stack

| Concern | Choice | Rationale |
|---|---|---|
| UI | React 19 + TypeScript 5.9 (strict) | Component model, type safety |
| Build | Vite 7 | Fast DX, standard static output |
| Styling | Tailwind CSS 4 + `@tailwindcss/vite` | Token-driven theme (`@theme` in `index.css`), no config file needed |
| Animation | Motion for React (`motion`) | Kinetic typography, variants, scroll APIs; `MotionConfig reducedMotion="user"` |
| Icons | Lucide React (+ one custom SVG) | Consistent stroke icon set |
| Routing | None — single-page anchor navigation | Brief prefers a scrolling portfolio; React Router unnecessary |
| Hosting | Static (`dist/`) on Vercel | Zero-backend deployment |

Dependencies are minimal: `react`, `react-dom`, `motion`, `lucide-react` +
dev tooling. No GSAP/Three.js (no effect justified them).

## 2. Architecture

Single-page app, strictly layered:

```
data (typed content) → components (presentation) → sections (composition) → App
```

- `src/types/content.ts` — single source of content interfaces.
- `src/data/*.ts` — all copy/content; swappable without touching UI.
- `src/animations/variants.ts` — shared variants + easing; variant targets
  carry no transition so call sites tune duration/delay (hero choreography).
- `src/components/` — Navbar, Footer, AnimatedText, SectionHeading, Reveal,
  Button, DemoTag, SmartImage, SocialIcon.
- `src/sections/` — Hero, About, Career, Ventures, Achievements, Media,
  Contact (8th section = Footer under `components/`).
- `src/hooks/` — `useActiveSection` (IntersectionObserver scroll-spy),
  `scrollToTop` (reduced-motion aware).

## 3. Data structure

Typed records per section (`CareerMilestone`, `Venture`, `Achievement`,
`MediaItem`, `SocialLink`, `NavLink`) plus `profile`/`contact` constants.
Optional fields (`image?`, `website?`, `url?`, `featured?`) drive
conditional UI. Adding content = editing one data file; no component
changes required.

## 4. Routing approach

Anchor navigation (`#section`) with CSS `scroll-behavior: smooth` +
`scroll-margin-top`. Section observation via IntersectionObserver with a
`-35% / -60%` root-margin band keeps the nav pill honest.

## 5. Animation implementation

- Hero: mount-triggered `initial/animate` sequence with per-element delays
  (0.2 s → 1.6 s); portrait zoom + `useScroll` parallax (gated by
  `useReducedMotion`).
- Sections: `whileInView` + `viewport={{ once: true, margin: "-72px" }}`.
- Timeline: `useScroll` target offsets → `useSpring` scaleY progress line.
- Nav pill: shared `layoutId` for animated indicator.
- Mobile menu: `AnimatePresence` overlay, staggered link variants.

## 6. Asset management

Images local under `public/images/` (Unsplash demo photography, JPG,
≤ ~190 KB each). `SmartImage` renders `loading="lazy"`/`decoding="async"`
for below-fold, `fetchPriority="high"` for the hero, and swaps to
`/images/placeholder.svg` on error. OG image + favicon included.

## 7. SEO implementation

`index.html`: title, meta description, OG tags, theme-color, canonical
URL placeholder (commented), Google Fonts preconnect + stylesheet, noscript
message. Semantic single `h1`, per-section landmarks via `aria-label`.

## 8. Performance strategy

- Below-fold images lazy; hero eager/high-priority; fixed aspect ratios
  avoid CLS.
- Animation limited to transform/opacity; `will-change` only on masked
  lines; once-only reveals; no scroll listeners on the hot path (passive
  listener for nav state only).
- Production bundle: ~410 KB raw / ~129 KB gzip JS (React + Motion),
  ~45 KB / ~8 KB gzip CSS — within target for a rich SPA without heavy 3D.

## 9. Deployment architecture

Static output `dist/` from `npm run build` (`tsc -b && vite build`).
Vercel: Vite preset, no rewrites needed (no client routing). SEO fields
with production-domain comments must be finalised post-deploy.

## 10. Technical limitations

- No backend → no real form submissions (documented in UI + docs).
- Google Fonts requires network; system fallbacks defined.
- Scroll-spy uses viewport-band heuristics (not a router).
- No automated E2E suite in-repo (manual browser verification performed;
  see TESTING-PLAN / FINAL-REPORT).
