import { loadConfig } from "../config.js";
import { createDatabase } from "../db.js";
import { runMigrations } from "../migrations.js";

/**
 * `npm run seed:demo` — populates single records (profile, contact, settings)
 * with the clearly-labelled demo content, and publishes the four demo
 * collection items. Collection records remain unpublished unless they exist
 * as drafts; the demo entries mirror the public demo site content.
 *
 * Idempotent: running it again overwrites the single records' drafts (not
 * the live versions) and upserts settings.
 *
 * NOTE: nothing here is verified information about Sir Enjoy — it is the
 * demo content from the approved concept, ready for review in the CMS.
 */
async function main(): Promise<void> {
  const config = loadConfig();
  const db = createDatabase(config);

  try {
    const applied = await runMigrations(db, config.migrationsDir);
    if (applied.length > 0) console.log(`Migrations applied: ${applied.join(", ")}`);

    const profile = {
      name: "Sir Enjoy",
      wordmark: "SIR ENJOY",
      role: "Technology Executive & CEO",
      heroHeadline: ["Building Tomorrow.", "Leading Beyond."],
      heroIntro:
        "A technology executive and chief executive officer shaping ambitious ventures at the intersection of innovation, strategy and people. This introduction is placeholder copy — it will be replaced with Sir Enjoy's verified positioning statement.",
      heroTraits: ["Vision", "Strategy", "Execution"],
      heroImageMediaId: null,
      heroImageUrl: "/images/hero-portrait.jpg",
      heroImageAlt: "Demo portrait: stock photograph of an executive in a dark tailored suit, used as a temporary stand-in for Sir Enjoy",
      aboutHeading: ["Purpose-led", "leadership."],
      aboutIntro: [
        "This biography is placeholder copy prepared for the concept presentation. It demonstrates the editorial tone and structure the final biography will follow once verified details about Sir Enjoy's background are provided.",
        "The finished profile will describe his leadership philosophy, the industries he operates in and the mission that drives his work — written with the same editorial voice shown here.",
        "Nothing on this page states a verified fact about Sir Enjoy. All names, dates, organisations and figures are clearly labelled demo entries awaiting approval and replacement.",
      ],
      philosophy:
        "Great leadership is quiet confidence in loud moments — the discipline to listen, the clarity to decide and the courage to build what others hesitate to imagine.",
      values: [
        { title: "Vision first", description: "Chart a direction bold enough that people rally behind it and clear enough that teams can execute it." },
        { title: "People over process", description: "Organisations move at the speed of trust. Invest in people and the process takes care of itself." },
        { title: "Craft as standard", description: "Excellence is not a milestone, it is the baseline. Every detail compounds into reputation." },
        { title: "Build for decades", description: "Make decisions that remain sound long after quarterly noise fades. Legacy over hype." },
      ],
      approach: [
        { step: "01", title: "Listen before leading", description: "Understand the market, the team and the mission before committing direction." },
        { step: "02", title: "Decide with clarity", description: "Weigh the options once, then move decisively — slow decisions cost more than wrong ones corrected early." },
        { step: "03", title: "Empower the builders", description: "Set the destination, resource the team and remove obstacles rather than steering every turn." },
      ],
      portraitMediaId: null,
      portraitUrl: "/images/about-portrait.jpg",
      portraitAlt: "Demo portrait: stock photograph of an executive wearing glasses and a navy blazer, used as a temporary stand-in for Sir Enjoy",
    };

    const contact = {
      heading: ["Let's build", "what comes next."],
      invitation:
        "For speaking invitations, press enquiries, advisory conversations or partnership proposals, reach out directly. Every message is read personally.",
      email: "connect@sir-enjoy.example",
      emailSubject: "Professional enquiry — Sir Enjoy portfolio",
      note:       "Placeholder contact details shown for this concept demo. Use the enquiry form to send a private message through the portfolio contact system.",
      socials: [
        { label: "LinkedIn", href: "https://www.linkedin.com/", icon: "linkedin", placeholder: true },
        { label: "X (Twitter)", href: "https://x.com/", icon: "x", placeholder: true },
        { label: "Instagram", href: "https://www.instagram.com/", icon: "instagram", placeholder: true },
        { label: "YouTube", href: "https://www.youtube.com/", icon: "youtube", placeholder: true },
      ],
    };

    const settings = {
      seoTitle: "Sir Enjoy — Technology Executive & CEO | Personal Portfolio",
      seoDescription:
        "Personal portfolio of Sir Enjoy, technology executive and CEO. Career journey, ventures, achievements, media appearances and professional contact. Concept demo with placeholder content.",
      sections: { home: true, about: true, career: true, ventures: true, achievements: true, media: true, contact: true, footer: true },
      demoBannerEnabled: true,
      demoBannerText: "Concept demo — all content is placeholder pending verification",
    };

    const career = [
      {
        period: "2020 — Present",
        role: "Founder & Chief Executive Officer",
        organisation: "Northwind Technologies (demo)",
        summary: "Placeholder entry showing how the current chief executive role will be presented, with space for scope, scale and strategy highlights.",
        highlights: [
          "Founded the company and lead its board and executive team",
          "Directed product and market expansion strategy",
          "Represent the company publicly and with partners",
        ],
        imageMediaId: null,
        imageUrl: "/images/career-building.jpg",
        imageAlt: "Demo image: modern glass office towers photographed from below, standing in for the founder's current company",
        sortOrder: 0,
      },
      {
        period: "2016 — 2020",
        role: "Chief Operating Officer",
        organisation: "Helios Digital Group (demo)",
        summary: "Placeholder entry illustrating how a senior operations leadership chapter will read once verified details are supplied.",
        highlights: [
          "Scaled day-to-day operations across multiple markets",
          "Built the delivery organisation and its leadership bench",
          "Led operational turnaround initiatives",
        ],
        imageMediaId: null,
        imageUrl: "/images/career-team.jpg",
        imageAlt: "Demo image: executive team collaborating around a table in a bright office",
        sortOrder: 1,
      },
      {
        period: "2012 — 2016",
        role: "Vice President, Engineering",
        organisation: "Vertex Systems (demo)",
        summary: "Placeholder entry showing how a technical leadership chapter will be structured, including platform and team responsibilities.",
        highlights: [
          "Owned engineering platform and architecture direction",
          "Grew and mentored multi-disciplinary engineering teams",
          "Shipped flagship products to market",
        ],
        imageMediaId: null,
        imageUrl: "/images/career-office.jpg",
        imageAlt: "Demo image: contemporary office lounge with warm lighting, representing an engineering leadership role",
        sortOrder: 2,
      },
      {
        period: "2008 — 2012",
        role: "Senior Software Engineer",
        organisation: "Atlas Labs (demo)",
        summary: "Placeholder entry demonstrating how early-career technical foundations will be presented in the final timeline.",
        highlights: [
          "Engineered core product systems end to end",
          "Championed engineering quality and code review culture",
          "Progressed from individual contributor to team lead",
        ],
        imageMediaId: null,
        imageUrl: null,
        imageAlt: "",
        sortOrder: 3,
      },
    ];

    const ventures = [
      {
        name: "Northwind Technologies",
        sector: "Enterprise Software",
        role: "Founder & CEO",
        description: "Demo venture card. Placeholder description showing how the flagship technology venture will be introduced — its products, market and ambition.",
        website: "https://example.com/",
        imageMediaId: null,
        imageUrl: "/images/venture-tech.jpg",
        imageAlt: "Demo image: glowing global network visual representing a technology venture",
        sortOrder: 0,
      },
      {
        name: "Helios Advisory Partners",
        sector: "Executive Advisory",
        role: "Principal",
        description: "Demo venture card. Placeholder description for an advisory practice supporting founders and boards on strategy and scale.",
        website: "https://example.com/",
        imageMediaId: null,
        imageUrl: "/images/venture-meeting.jpg",
        imageAlt: "Demo image: professionals meeting around a boardroom table",
        sortOrder: 1,
      },
      {
        name: "Bronze Orbit Labs",
        sector: "Deep Tech R&D",
        role: "Co-founder",
        description: "Demo venture card. Placeholder description for a research-driven laboratory exploring emerging technologies and applied innovation.",
        website: "https://example.com/",
        imageMediaId: null,
        imageUrl: "/images/venture-hardware.jpg",
        imageAlt: "Demo image: macro photograph of a circuit board representing deep-tech research",
        sortOrder: 2,
      },
      {
        name: "The Executive Table",
        sector: "Community Initiative",
        role: "Patron & Host",
        description: "Demo venture card. Placeholder description for a private forum convening technology leaders around long-term thinking.",
        website: null,
        imageMediaId: null,
        imageUrl: "/images/venture-city.jpg",
        imageAlt: "Demo image: city skyline at dusk representing an executive community initiative",
        sortOrder: 3,
      },
    ];

    const achievements = [
      { title: "Technology Innovator of the Year", organisation: "National Technology Awards (demo)", period: "2023", category: "Award", description: "Demo entry showing how a flagship industry award will be presented, with space for the jury citation and context.", imageMediaId: null, imageUrl: null, imageAlt: "", sortOrder: 0 },
      { title: "Top 50 Technology CEOs", organisation: "Executive Quarterly (demo)", period: "2022", category: "Recognition", description: "Demo entry illustrating how industry listing recognition will be displayed in the final version.", imageMediaId: null, imageUrl: null, imageAlt: "", sortOrder: 1 },
      { title: "Certified Board Director", organisation: "Institute of Directors (demo)", period: "2021", category: "Certification", description: "Demo entry demonstrating the treatment for professional certifications and credentials.", imageMediaId: null, imageUrl: null, imageAlt: "", sortOrder: 2 },
      { title: "Company of the Year — Enterprise Software", organisation: "Regional Business Press (demo)", period: "2020", category: "Award", description: "Demo entry showing how a company-level award earned under Sir Enjoy's leadership will be presented.", imageMediaId: null, imageUrl: null, imageAlt: "", sortOrder: 3 },
      { title: "Keynote — Global Leadership Summit", organisation: "Global Leadership Summit (demo)", period: "2019", category: "Milestone", description: "Demo entry for career milestones such as headline speaking engagements at major summits.", imageMediaId: null, imageUrl: null, imageAlt: "", sortOrder: 4 },
      { title: "Engineering Excellence Fellowship", organisation: "Atlas Labs Foundation (demo)", period: "2014", category: "Recognition", description: "Demo entry demonstrating earlier-career recognition earlier in the executive journey.", imageMediaId: null, imageUrl: null, imageAlt: "", sortOrder: 5 },
    ];

    const publications = [
      { title: "Leading through the next decade of technology", outlet: "The Executive Review (demo)", dateLabel: "October 2026", category: "Interview", description: "Demo feature card. Placeholder description showing how a long-form executive interview will be summarised and linked.", url: "https://example.com/", imageMediaId: null, imageUrl: "/images/media-stage.jpg", imageAlt: "Demo image: executive speaker on stage at a technology conference", isFeatured: true, sortOrder: 0 },
      { title: "The discipline behind bold strategy", outlet: "Founders Digest (demo)", dateLabel: "June 2026", category: "Article", description: "Demo article card. Placeholder description for a written op-ed on decision-making and leadership discipline.", url: "https://example.com/", imageMediaId: null, imageUrl: "/images/media-writing.jpg", imageAlt: "Demo image: hand writing notes in a notebook beside a coffee cup", isFeatured: false, sortOrder: 1 },
      { title: "Building companies that outlive hype cycles", outlet: "The Long Game Podcast (demo)", dateLabel: "March 2026", category: "Podcast", description: "Demo podcast card. Placeholder description for an audio episode on durable company building.", url: "https://example.com/", imageMediaId: null, imageUrl: "/images/media-podcast.jpg", imageAlt: "Demo image: professional studio microphone in soft light", isFeatured: false, sortOrder: 2 },
      { title: "Fireside: technology leadership in emerging markets", outlet: "Global Leadership Summit (demo)", dateLabel: "November 2025", category: "Speaking", description: "Demo speaking card. Placeholder description for a fireside conversation at an international summit.", url: "https://example.com/", imageMediaId: null, imageUrl: "/images/media-conference.jpg", imageAlt: "Demo image: audience seated at a large industry conference", isFeatured: false, sortOrder: 3 },
    ];

    // Single records: store drafts AND publish live in one operation.
    await db.query(
      `INSERT INTO profiles (id, data, draft_data, published_at)
       VALUES (1, $1, $1, now())
       ON CONFLICT (id) DO UPDATE SET draft_data = EXCLUDED.draft_data`,
      [JSON.stringify(profile)],
    );
    await db.query(
      `INSERT INTO contact_info (id, data, draft_data, published_at)
       VALUES (1, $1, $1, now())
       ON CONFLICT (id) DO UPDATE SET draft_data = EXCLUDED.draft_data`,
      [JSON.stringify(contact)],
    );
    await db.query(
      `INSERT INTO site_settings (id, data)
       VALUES (1, $1)
       ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data`,
      [JSON.stringify(settings)],
    );

    // Collections: create as drafts; publish immediately (clearly demo).
    const careerCols = "period, role, organisation, summary, highlights, image_media_id, image_url, image_alt, sort_order, draft_data, is_published, published_at";
    const existingCareer = await db.query<{ count: string }>("SELECT count(*)::text AS count FROM career_items");
    if (Number(existingCareer.rows[0].count) === 0) {
      for (const item of career) {
        await db.query(
          `INSERT INTO career_items (${careerCols})
           VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, $8, $9, $10, true, now())`,
          [item.period, item.role, item.organisation, item.summary, JSON.stringify(item.highlights), item.imageMediaId, item.imageUrl, item.imageAlt, item.sortOrder, JSON.stringify(item)],
        );
      }
    }

    const existingVentures = await db.query<{ count: string }>("SELECT count(*)::text AS count FROM ventures");
    if (Number(existingVentures.rows[0].count) === 0) {
      for (const item of ventures) {
        await db.query(
          `INSERT INTO ventures (name, sector, role, description, website, image_media_id, image_url, image_alt, sort_order, draft_data, is_published, published_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, true, now())`,
          [item.name, item.sector, item.role, item.description, item.website, item.imageMediaId, item.imageUrl, item.imageAlt, item.sortOrder, JSON.stringify(item)],
        );
      }
    }

    const existingAchievements = await db.query<{ count: string }>("SELECT count(*)::text AS count FROM achievements");
    if (Number(existingAchievements.rows[0].count) === 0) {
      for (const item of achievements) {
        await db.query(
          `INSERT INTO achievements (title, organisation, period, category, description, image_media_id, image_url, image_alt, sort_order, draft_data, is_published, published_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, true, now())`,
          [item.title, item.organisation, item.period, item.category, item.description, item.imageMediaId, item.imageUrl, item.imageAlt, item.sortOrder, JSON.stringify(item)],
        );
      }
    }

    const existingPublications = await db.query<{ count: string }>("SELECT count(*)::text AS count FROM publications");
    if (Number(existingPublications.rows[0].count) === 0) {
      for (const item of publications) {
        await db.query(
          `INSERT INTO publications (title, outlet, date_label, category, description, url, image_media_id, image_url, image_alt, is_featured, sort_order, draft_data, is_published, published_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, true, now())`,
          [item.title, item.outlet, item.dateLabel, item.category, item.description, item.url, item.imageMediaId, item.imageUrl, item.imageAlt, item.isFeatured, item.sortOrder, JSON.stringify(item)],
        );
      }
    }

    await db.query(
      `INSERT INTO activity_logs (action, entity_type, summary)
       VALUES ('seed_demo', 'site_settings', 'Demo content seeded (clearly labelled placeholders)')`,
    );

    console.log("Seed complete: profile, contact, settings stored and published; demo collection items created and published.");
    console.log("Reminder: all seeded content is clearly-labelled demo placeholder — replace via the admin dashboard.");
  } finally {
    await db.close();
  }
}

main().catch((error) => {
  console.error("Seed failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
