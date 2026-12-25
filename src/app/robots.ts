import type { MetadataRoute } from "next";

import { site } from "@/config/site";

export default function robots(): MetadataRoute.Robots {
  // Crawling stays allowed even when the site is not indexable: Google has to read the page to
  // see its "noindex" tag.
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: site.indexable ? `${site.url}/sitemap.xml` : undefined,
  };
}
