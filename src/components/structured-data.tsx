import { links, site } from "@/config/site";
import { skillGroups } from "@/content/skills";

/** Tells search engines who this page is about, in the format they understand. */
export function StructuredData() {
  const data = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    dateModified: site.lastUpdated,
    mainEntity: {
      "@type": "Person",
      name: site.name,
      alternateName: "Joo Ming",
      url: site.url,
      image: `${site.url}/opengraph-image.jpg`,
      jobTitle: site.role,
      description: site.description,
      worksFor: { "@type": "Organization", name: site.company },
      alumniOf: {
        "@type": "CollegeOrUniversity",
        name: "Asia Pacific University of Technology and Innovation",
      },
      knowsAbout: skillGroups.flatMap((group) => group.skills.map((skill) => skill.name)),
      sameAs: [links.github, links.linkedin],
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
