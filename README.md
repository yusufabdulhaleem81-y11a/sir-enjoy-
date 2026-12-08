# Sir Enjoy — Executive Personal Brand Portfolio

A premium executive personal portfolio website for **Sir Enjoy** (technology
executive & CEO), built as a **concept/demo version** for feedback and
approval. Design direction: *Futuristic Executive Luxury* — cinematic,
editorial, masculine, deliberately free of neon, cyberpunk clichés and emoji.

> **Important:** This is a demo. No biographical facts, career history,
> companies, awards or statistics have been invented or verified. Every
> fabricated entity is clearly labelled as a *Demo entry* in the interface,
> and all copy lives in editable data files ready to be replaced with
> verified content (see `docs/CONTENT-MANAGEMENT.md`).

---

## Technology stack

| Layer | Choice |
|---|---|
| UI library | React 19 + TypeScript (strict) |
| Build tool | Vite 7 |
| Styling | Tailwind CSS 4 (`@tailwindcss/vite`, theme tokens in `src/index.css`) |
| Animation | Motion for React (`motion`) — kinetic typography + cinematic reveals |
| Icons | Lucide React + one custom inline SVG (X glyph) |
| Hosting target | Vercel-compatible static build (also works on Netlify/GitHub Pages) |

No backend, database, authentication or admin dashboard is included by design.

## Features

- **Eight sections:** Hero, About, Career Journey, Ventures, Achievements &
  Recognition, Media & Publications, Contact, Footer.
- **Cinematic hero:** sequenced entrance choreography (nav → badge → masked
  headline lines → intro → CTAs → traits), portrait mask reveal with slow
  zoom, subtle scroll parallax and film-grain overlay.
- **Scroll storytelling:** scroll-spy navigation with animated active pill,
  scroll-driven timeline progress line, `whileInView` reveals on every
  section, kinetic typography headings.
- **Full navigation system:** responsive desktop nav, full-screen mobile
  menu (Escape-to-close, body-scroll lock, staggered links), smooth
  scrolling, active section indication, back-to-top.
- **Honest demo content:** `Demo entry` chips on every fabricated entity;
  no emoji anywhere; no invented statistics (counters intentionally omitted).
- **Graceful image fallback:** missing images swap to a styled SVG
  placeholder instead of a broken image.
- **Accessibility:** semantic HTML, skip link, keyboard-friendly menu,
  visible focus states, descriptive alt text, `prefers-reduced-motion`
  support (Motion `MotionConfig reducedMotion="user"` + CSS guards).
- **SEO:** title, meta description, Open Graph tags, canonical URL
  placeholder, favicon, semantic section structure.

## Project structure

```
sir-enjoy-portfolio/
├── public/
│   ├── favicon.svg               # SE monogram favicon
│   └── images/                   # demo photography (Unsplash, see credits)
│       └── placeholder.svg       # graceful missing-image fallback
├── src/
│   ├── animations/variants.ts    # shared motion variants + easing
│   ├── components/
│   │   ├── AnimatedText/         # kinetic typography (masked line reveals)
│   │   ├── Buttons/              # primary / outline / ghost buttons
│   │   ├── Footer/
│   │   ├── Navbar/               # desktop nav + mobile overlay menu
│   │   ├── Reveal/               # generic scroll reveal wrapper
│   │   ├── SectionHeading/       # eyebrow + display title + description
│   │   └── ui/                   # DemoTag, SmartImage, SocialIcon
│   ├── data/                     # ALL portfolio content (edit here)
│   ├── hooks/                    # useActiveSection, scrollToTop
│   ├── sections/                 # Hero, About, Career, Ventures,
│   │                             # Achievements, Media, Contact
│   ├── types/content.ts          # shared content interfaces
│   ├── App.tsx                   # composition + MotionConfig
│   ├── index.css                 # Tailwind theme tokens + base styles
│   └── main.tsx
├── docs/                         # PRD, DESIGN-PRD, TECHNICAL-PRD,
│                                 # TESTING-PLAN, CONTENT-MANAGEMENT,
│                                 # FINAL-REPORT
├── index.html                    # SEO + fonts
├── eslint.config.js
├── vite.config.ts
└── package.json
```

## Getting started

Prerequisites: Node.js 20.19+ (or 22.12+), npm 10+.

```bash
# install dependencies
npm install

# start the dev server (http://localhost:5173)
npm run dev

# type checking (tsc -b)
npm run typecheck

# lint (ESLint 9, flat config)
npm run lint

# production build (typecheck + vite build)
npm run build

# preview the production build locally (http://localhost:4173)
npm run preview
```

## Deployment (Vercel)

1. Push the repository to GitHub.
2. In Vercel: **Add New → Project** → import the repo.
3. Framework preset **Vite** (auto-detected). Build command `npm run build`,
   output directory `dist`.
4. Deploy. After the domain is known, set the canonical URL and absolute
   Open Graph image URL in `index.html` (marked with comments).

## Replacing demo images

1. Add your files to `public/images/` (recommended: JPG, ≤ 300 KB each,
   landscape 1600×1000 for cards, portrait 1000×1250 for the hero).
2. Update the paths and `alt` text in the matching file in `src/data/`
   (or `src/sections/Hero/Hero.tsx` / `About.tsx` for the portraits).
3. Keep filenames lowercase-kebab (`executive-portrait.jpg`).

The hero portrait, about portrait and their "demo" captions live directly in
`src/sections/Hero/Hero.tsx` and `src/sections/About/About.tsx`; once real
photographs of Sir Enjoy are supplied, remove the "Demo portrait — stock
photo" captions too.

## Updating content

All copy is centralised in `src/data/`:

| File | Contents |
|---|---|
| `profile.ts` | Name, role, hero headline/intro, biography, philosophy, values, approach |
| `career.ts` | Career timeline entries |
| `ventures.ts` | Ventures, roles, descriptions, links |
| `achievements.ts` | Awards, certifications, milestones, recognition |
| `media.ts` | Interviews, articles, podcasts, speaking, press |
| `contact.ts` | Email, social links |
| `navigation.ts` | Nav labels/sections |

Full walkthrough (including how to add entries) is in
`docs/CONTENT-MANAGEMENT.md`.

## Configuring contact & social links

- `src/data/contact.ts` → `contact.email` (currently the reserved
  `.example` placeholder `connect@sir-enjoy.example`) and `socials[]`
  hrefs (currently platform home pages).
- The contact section intentionally ships **without a form**. Real message
  submission would require an external service (e.g. Formspree/Resend) or a
  backend; this build is frontend-only and makes no fake submissions.
- Re-run `npm run lint` after edits; commit and deploy.

## Known limitations

- Demo content throughout — must be replaced with verified facts before
  public launch.
- Fonts load from Google Fonts (requires network at runtime); the stack
  falls back to Georgia/system fonts offline.
- No contact form (by design, see above).
- No automated end-to-end suite installed; testing was performed via type
  checking, linting, production build and manual browser verification
  (see `docs/FINAL-REPORT.md`).

## Future improvements

- Add verified photography and copy after Sir Enjoy's approval.
- Optional contact form via a provider (Formspree, Web3Forms) once approved.
- `og-image` finalisation with the production domain.
- Lighthouse CI in a GitHub Action; Playwright E2E for key journeys.
- Optional subtle CMS-less Markdown pipeline if copy volume grows.

## Image credits

Demo photography: [Unsplash](https://unsplash.com) (Unsplash License — free
to use). Files in `public/images/` are temporary stand-ins and **do not**
depict Sir Enjoy. Replace before publishing.
