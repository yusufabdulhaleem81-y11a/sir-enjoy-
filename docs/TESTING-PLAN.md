# TESTING PLAN — Sir Enjoy Portfolio

## 1. Strategy

Layered verification with honest reporting (no fictional results):

1. **Static analysis** — strict TypeScript (`tsc -b`), ESLint 9.
2. **Build verification** — production `vite build` must succeed.
3. **Runtime/visual** — dev + preview servers exercised in a real browser
   (Chromium via automation): screenshots, interactions, console monitoring.
4. **Responsive** — desktop (1440×900), laptop (1280×800), tablet
   (768×1024), mobile (390×844) viewports.
5. **Functional** — navigation, menu, links, buttons, fallbacks.

Automated E2E (Playwright specs in-repo) is not part of this concept
deliverable; runtime checks are performed with browser automation and
recorded truthfully in `FINAL-REPORT.md`.

## 2. Functional test cases

| ID | Case | Steps | Expected |
|---|---|---|---|
| F-01 | All nav links navigate | Click each desktop nav item | Page scrolls to matching section; active pill updates |
| F-02 | Smooth scrolling | Click nav / hero CTAs | Animated scroll, no jump |
| F-03 | Hero CTAs | Click "Explore the journey" + "Get in touch" | Land on About / Contact |
| F-04 | Mobile menu open/close | Tap burger → tap link; Escape; close X | Overlay opens with staggered links; closes on all paths; body scroll locked while open |
| F-05 | Active section indication | Scroll through page | Highlighted nav item follows section |
| F-06 | Back-to-top | Scroll down, click footer "Top" | Smooth scroll to top |
| F-07 | Email links | Click contact + footer email | `mailto:` opens compose to placeholder address |
| F-08 | Social links | Hover + click each icon | Correct platform URL in new tab, labelled "(placeholder link)" |
| F-09 | Venture/media external links | Click card links | example.com in new tab (`noopener`) |
| F-10 | Image fallback | Force 404 on an image | Styled SVG placeholder shown, no broken image icon |
| F-11 | Section links from footer | Click all | Correct navigation |

## 3. Responsive test cases

| ID | Viewport | Expected |
|---|---|---|
| R-01 | 1440×900 | Full editorial layouts; nav inline; no overflow |
| R-02 | 1280×800 | Same as desktop; typography scales |
| R-03 | 768×1024 | Stacked hero (text → portrait), burger nav, 2-col card grids |
| R-04 | 390×844 | Single column; burger menu; readable type; touch targets ≥ 44 px; no horizontal scroll |
| R-05 | All | No clipped text; images crop correctly (`object-cover`); sections evenly paced |

## 4. Accessibility checks

| ID | Check | Expected |
|---|---|---|
| A-01 | Skip link | First Tab shows "Skip to content", activates main |
| A-02 | Keyboard nav | All interactive elements reachable, logical order |
| A-03 | Focus visibility | 2 px bronze outline on every focused control |
| A-04 | Mobile menu a11y | `aria-expanded`, `role="dialog"`, Escape closes |
| A-05 | Headings | Single h1; h2 per section; no skipped levels |
| A-06 | Images | Every meaningful image has descriptive alt (marked demo) |
| A-07 | Reduced motion | With OS "reduce motion": entrance/scroll animations suppressed (Motion `reducedMotion="user"`), smooth-scroll disabled |
| A-08 | Contrast | Body text ≥ AA on espresso (sand ≈ 10.9:1); charcoal used only for fine print |

## 5. Animation checks

| ID | Check | Expected |
|---|---|---|
| M-01 | Hero choreography | Sequenced: nav → badge → headline → intro → CTAs → traits; portrait reveal + zoom |
| M-02 | Section reveals | Fade-up once per section, never re-triggering on scroll-back |
| M-03 | Timeline | Progress line fills with scroll; entries reveal progressively |
| M-04 | Nav pill | Slides between items smoothly |
| M-05 | Perf sanity | No jank in normal scrolling; no animation-delayed content access |

## 6. Image loading checks

Hero eager + high priority; below-fold lazy; placeholder SVG on failure;
no layout shift from aspect-ratio boxes.

## 7. Navigation checks

Anchors resolve to real IDs; `scroll-margin-top` prevents overlap under
fixed nav; footer nav mirrors header; mobile overlay locks scroll.

## 8. Build verification

`tsc -b` clean; `eslint .` clean; `npm run build` produces `dist/`
(index.html, hashed CSS/JS, copied `public/` assets incl. favicon +
images); `npm run preview` serves the production build.

## 9. Performance checks

Bundle size recorded from build output; lazy-loading attributes verified in
DOM; no console errors/warnings during a full-page pass.

## 10. Expected results summary

All functional/responsive/a11y/animation/build cases pass in the concept
demo. Any case not executed, or executed with caveats (e.g. platform social
links open generic home pages by design), is recorded as such in
`FINAL-REPORT.md` — nothing is claimed as passed without observation.
