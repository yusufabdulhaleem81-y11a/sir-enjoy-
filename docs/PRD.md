# PRD — Sir Enjoy Executive Personal Brand Portfolio

**Version:** 1.0 (concept demo) · **Status:** Implemented · **Owner:** Project team

---

## 1. Product vision

A memorable, cinematic digital presence that positions Sir Enjoy as a
credible, forward-thinking technology executive — presenting identity,
leadership, career journey, ventures, achievements, media and contact in one
premium scrolling experience.

**This deliverable is a concept demo** intended for Sir Enjoy's feedback and
approval. It contains clearly-labelled placeholder content only; no personal
facts are fabricated or presented as real.

## 2. Business objectives

1. Win approval of the visual/UX direction from Sir Enjoy.
2. Demonstrate how his real story will be presented once supplied.
3. Establish a maintainable frontend foundation where all content can be
   swapped without redesign work.
4. Provide a deployment-ready static site (Vercel-compatible).

## 3. Target audience

| Audience | Need |
|---|---|
| Sir Enjoy (primary reviewer) | Judge the design direction and presentation of his story |
| Executives, investors, partners | Verify credibility, leadership and ventures quickly |
| Press & event organisers | Find speaking/press angles and a contact route |
| Talent & collaborators | Understand vision, values and ventures |

## 4. User needs

- Instantly grasp who Sir Enjoy is and what he represents (hero, < 5 s).
- Scan career progression without reading walls of text.
- Browse ventures, achievements and media visually.
- Reach a contact route with zero friction.
- Use the site comfortably on any device or input method.

## 5. Functional requirements

| ID | Requirement | Status |
|---|---|---|
| F1 | Premium fixed navigation with section links, active indication, mobile menu | Implemented |
| F2 | Hero with headline, positioning, dual CTAs, portrait, scroll cue | Implemented |
| F3 | About: biography, philosophy, values, leadership approach, supporting image | Implemented |
| F4 | Career timeline with progressive scroll reveals | Implemented |
| F5 | Ventures grid with image, role, sector, description, optional link | Implemented |
| F6 | Achievements: awards, certifications, milestones, recognition | Implemented |
| F7 | Media: interviews/articles/podcasts/speaking/press cards with links | Implemented |
| F8 | Contact: invitation, email link, social links, enquiry types | Implemented |
| F9 | Footer: wordmark, positioning, nav, socials, copyright, back-to-top | Implemented |
| F10 | Smooth scrolling between sections | Implemented |
| F11 | All content driven by typed data files | Implemented |
| F12 | Image fallback on load failure | Implemented |
| F13 | Contact form | Intentionally omitted (needs external service/backend — documented in UI + docs) |
| F14 | Verified statistics counters | Intentionally omitted until verified figures exist |

## 6. Non-functional requirements

- **Performance:** lightweight dependency set; below-fold images lazy-loaded;
  hero image eager + high priority; no heavy 3D; build ≤ ~500 KB raw JS.
- **Accessibility:** WCAG-minded contrast, semantic HTML, keyboard nav,
  focus states, reduced-motion support.
- **Responsiveness:** large desktop → laptop → tablet → mobile; no
  horizontal overflow.
- **Quality:** strict TypeScript, ESLint clean, production build clean.
- **Maintainability:** single-source content files, reusable components.

## 7. Website sections

1. Home / Hero 2. About 3. Career Journey 4. Ventures & Businesses
5. Achievements & Recognition 6. Media & Publications 7. Contact 8. Footer

## 8. UX expectations

Editorial, art-directed feel: oversized Playfair Display headings, generous
whitespace, restrained Muted Bronze highlights, cinematic image reveals,
motion that guides attention without delaying content.

## 9. Scope

**In scope:** frontend SPA, all 8 sections, responsive + accessible
implementation, demo content architecture, docs, testing.

**Out of scope:** backend/CMS/database/auth, admin dashboard, real message
submission, i18n, dark/light theme switch (single dark art direction),
blog/CMS pipeline.

## 10. Success criteria

- All 8 sections implemented and visually on-direction.
- Navigation works on desktop and mobile; smooth scrolling functions.
- No emoji; SVG/Lucide icons only.
- Strict TypeScript passes; ESLint passes; production build succeeds.
- Documentation complete; testing results reported honestly.
- Zero fabricated "real" facts: every invented entity is labelled demo.
