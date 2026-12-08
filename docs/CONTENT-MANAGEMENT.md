# CONTENT MANAGEMENT — Sir Enjoy Portfolio

This is a **frontend-only** site: all content lives in typed TypeScript
data files under `src/data/`. There is no CMS or backend — you edit files,
save, and the dev server hot-reloads; deploys rebuild statically.

> **Golden rule:** nothing currently in the data files is verified
> information about Sir Enjoy. Replace every value before public launch,
> and remove the corresponding `DemoTag`/demo disclaimers in the sections
> once real content is in place.

## Where content lives

| File | Controls |
|---|---|
| `src/data/profile.ts` | Name, wordmark, role, hero headline/intro/traits, about paragraphs, philosophy, values, leadership approach |
| `src/data/career.ts` | Career timeline entries |
| `src/data/ventures.ts` | Venture cards |
| `src/data/achievements.ts` | Awards / certifications / milestones / recognition |
| `src/data/media.ts` | Interviews, articles, podcasts, speaking, press |
| `src/data/contact.ts` | Email + social links |
| `src/data/navigation.ts` | Nav labels and section order |
| `src/types/content.ts` | Shapes for all of the above |

## Update the biography

Edit `profile.aboutIntro` (array of paragraphs — add/remove freely),
`profile.philosophy` (single sentence quote) and `profile.aboutHeading`
(two headline lines). Long copy is fine; the layout wraps.

## Add a career milestone

Append to `careerMilestones` in `src/data/career.ts`:

```ts
{
  period: "2018 — 2021",           // displayed verbatim
  role: "Chief Product Officer",
  organisation: "Real Company Ltd",
  summary: "One or two sentences of context.",
  highlights: ["Scope item", "Achievement", "Responsibility"],
  image: "/images/my-photo.jpg",    // optional
  imageAlt: "Describe the image for screen readers",
}
```

Order renders top-to-bottom; the timeline alternates left/right
automatically.

## Add a venture / achievement / media item

Same pattern — append an object to `ventures`, `achievements` or
`mediaItems`. `website`/`url` are optional (omit → "Website link to be
added"). `featured: true` on a media item promotes it to the large card
(only one at a time). Achievement `category` must be one of
`Award | Certification | Milestone | Recognition` (drives the icon).

## Replace demo images

1. Drop files into `public/images/` (lowercase-kebab names, JPG,
   landscape 1600×1000 for cards, portrait ~1000×1250 for the hero).
2. Point the relevant `image` field at the new path and write a real
   `imageAlt`.
3. Portraits: hero + about images are wired in
   `src/sections/Hero/Hero.tsx` and `src/sections/About/About.tsx`.
   Replace their `src`, `alt`, and delete the "Demo portrait — stock photo"
   captions once real photographs of Sir Enjoy are used.
4. Update `public/images/og-image.jpg` for social sharing (1200×630).

If a path is wrong, the styled SVG placeholder shows instead of a broken
image — check the browser console/network when something looks off.

## Update social links & contact information

In `src/data/contact.ts`:

```ts
export const contact = {
  email: "real@domain.com",        // replaces the .example placeholder
  emailSubject: "Professional enquiry — Sir Enjoy portfolio",
  // ...heading/invitation/note copy
};
export const socials = [
  { label: "LinkedIn", href: "https://www.linkedin.com/in/real-profile/",
    icon: "linkedin", placeholder: false },
  ...
];
```

Set `placeholder: false` when a link is real (the UI label "(placeholder
link)" is supplied via aria-labels in components — update those labels in
`Contact.tsx`, `Footer.tsx`, `Navbar.tsx` if you want to change the copy).
If you later add a form service (Formspree, Web3Forms…), replace the
`mailto:` button in `Contact.tsx`; until then **no form exists by design**
— nothing pretends to submit messages.

## Removing demo markers after verification

- `DemoTag` chips: used per card/entry in Career, Ventures, Achievements,
  Media — delete the component usage once that entry is real.
- Section-level fine-print notes (e.g. About's closing note, Achievements'
  counters note): remove the `<p>`/`Reveal` blocks once facts are verified.
- Hero badge text "Concept demo" lives in `src/sections/Hero/Hero.tsx`.

## Workflow (frontend-only content updates)

1. Edit the relevant file in `src/data/`.
2. `npm run dev` → verify visually.
3. `npm run lint && npm run build` → commit → push → host redeploys.
