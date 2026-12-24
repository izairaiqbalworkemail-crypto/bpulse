import type { MetadataRoute } from "next";
import { brand } from "@/config/brand";
import { disallowedPaths } from "@/lib/seo";

/**
 * Crawler policy.
 *
 * Everything public is open to every crawler through the `*` group. The
 * explicit groups below name the documented AI *search* agents so their
 * access survives if the `*` group is ever tightened, and so the intent is
 * legible to a human reading robots.txt. They change nothing today, because
 * `*` already allows `/`.
 *
 * AI *training* crawlers (CCBot, GPTBot, Google-Extended, Amazonbot and the
 * rest) are deliberately not named. Allowing or blocking training is a
 * separate decision from allowing search, and it is the owner's to make.
 * See docs/seo/05-AI-DISCOVERY.md.
 */
const aiSearchAgents = [
  "Googlebot",
  "Bingbot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "PerplexityBot",
  "Perplexity-User",
  "ClaudeBot",
  "Claude-User",
  "Meta-ExternalAgent",
  "Applebot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: disallowedPaths,
      },
      ...aiSearchAgents.map((userAgent) => ({ userAgent, allow: "/" })),
    ],
    sitemap: `${brand.url}/sitemap.xml`,
  };
}