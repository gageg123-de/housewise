import type { MetadataRoute } from "next";
import { routePath, siteUrl } from "@/lib/site-config";
export default function robots(): MetadataRoute.Robots {
  const search = routePath("/search/");
  return {
    rules: { userAgent: "*", allow: [routePath("/"), `${search}$`], disallow: [search] },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
