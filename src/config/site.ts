/**
 * Everything about the site itself lives here.
 *
 * `indexable` decides whether Google may list this site. Only one portfolio should be listed at
 * a time, so keep it `false` while laujooming.vercel.app is the public one. To switch, set it to
 * `true` here and add a "noindex" robots tag to the old site.
 */
export const site = {
  name: "Lau Joo Ming",
  role: "Full stack embedded software engineer",
  company: "Komax",
  title: "Lau Joo Ming | Full stack embedded software engineer",
  description:
    "Lau Joo Ming is a full stack embedded software engineer at Komax. See his career, projects and skills, from React interfaces to .NET services.",
  /** Set NEXT_PUBLIC_SITE_URL in Vercel once you know the final address. */
  url:
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000"),
  indexable: false,
  lastUpdated: "2026-12-25",
} as const;

export const links = {
  github: "https://github.com/jooming02",
  linkedin: "https://www.linkedin.com/in/joo-ming-lau-974804235/",
  email: "laujm02@hotmail.com",
  resume: "/Lau-Joo-Ming-Resume.pdf",
} as const;
