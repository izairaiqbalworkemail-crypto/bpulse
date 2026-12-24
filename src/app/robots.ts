import type { MetadataRoute } from "next";
import { brand } from "@/config/brand";
import { disallowedPaths } from "@/lib/seo";


export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: disallowedPaths,
    },
    sitemap: `${brand.url}/sitemap.xml`,
  };
}
