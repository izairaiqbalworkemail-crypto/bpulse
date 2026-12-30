import type { Metadata } from "next";
import { brand } from "@/config/brand";

type PageSEO = {
  title: string;
  description: string;
  path: string;
  /** Override to exclude from indexing */
  robots?: string;
  /** Override the share image. By default a public page uses its own. */
  image?: string;
  /** Open Graph object type. Defaults to "website". */
  type?: "website" | "article" | "profile";
};

/** The suffix the root layout's title template appends to every page title. */
export const TITLE_SUFFIX = ` · ${brand.name}`;

/**
 * Bump this date when public content changes. The sitemap reports it as
 * `lastModified`. A date that moves on every request teaches crawlers to
 * ignore it, so this is a written date, not `new Date()`.
 */
export const CONTENT_UPDATED = "2026-12-26";

/**
 * The one canonical address for a path: absolute, no query string, no
 * fragment, no trailing slash. The homepage is the bare origin.
 */
export function canonicalUrl(path: string): string {
  const clean = path.split(/[?#]/)[0].replace(/\/+$/, "");
  if (clean === "") return brand.url;
  return `${brand.url}${clean.startsWith("/") ? clean : `/${clean}`}`;
}

/**
 * A trailing slash blocks what sits under a path and leaves the public
 * landing page at that path crawlable: `/read/` blocks the private
 * `/read/[token]` replies and keeps `/read` open. No trailing slash blocks
 * the page and everything beneath it.
 */
export const disallowedPaths = [
  // Private, token-based replies, briefs and reports.
  "/report/",
  "/read/",
  "/match/",
  "/brief/",
  "/careers/diagnostic/",
  "/careers/status/",
  "/careers/application",
  // Workspaces and sign-in.
  "/studio",
  "/admin",
  "/access",
  "/portal",
  "/workspace",
  // Work in progress and internal references.
  "/preview",
  "/design",
  // A receipt after a successful enquiry. Never indexed, never in the sitemap.
  "/thank-you",
  // Machine endpoints. Not pages.
  "/api/",
  "/search-index.json",
];

/**
 * Every fixed public page. The sitemap lists these, and the test beside
 * `src/content/seo-copy.ts` requires written search copy for each one.
 * Dynamic pages (projects, capabilities, people and so on) are added by the
 * sitemap from the content records.
 */
export const staticPublicRoutes = [
  "/",
  "/missions",
  "/services",
  "/vibe-code-cleanup",
  "/check",
  "/read",
  "/pricing",
  "/session",
  "/first-slice",
  "/how-it-works",
  "/standard",
  "/second-chair",
  "/products",
  "/lab",
  "/demo",
  "/work",
  "/team",
  "/careers",
  "/about",
  "/notices",
  "/contact",
  "/security",
  "/match",
  "/direct",
  "/legal",
  "/legal/data",
  "/start",
  "/industries",
  "/technologies",
  "/guides",
  "/tools/mvp-cost",
  "/tools/build-vs-buy",
] as const;

export type StaticPublicRoute = (typeof staticPublicRoutes)[number];

/** True when robots.txt blocks the path. Such a path never enters the sitemap. */
export function isDisallowed(path: string): boolean {
  return disallowedPaths.some((rule) =>
    rule.endsWith("/")
      ? path.startsWith(rule)
      : path === rule || path.startsWith(`${rule}/`) || path.startsWith(`${rule}?`),
  );
}

/** Let search engines show a full snippet and a large image preview. */
const indexable = {
  index: true,
  follow: true,
  googleBot: {
    index: true,
    follow: true,
    "max-snippet": -1,
    "max-image-preview": "large",
    "max-video-preview": -1,
  },
} satisfies Metadata["robots"];

/** For private, token-based and preview pages. */
export const noIndex = {
  index: false,
  follow: false,
} satisfies Metadata["robots"];

/** Sections whose pages each have a generated share image of their own. */
const imageSections = ["work", "team", "missions", "industries", "technologies", "guides", "products"];

/**
 * The address of a public page's own share image: the `opengraph-image`
 * file beside the page. Null for anything that is not a public page, which
 * then falls back to the brand image.
 *
 * It has to be named here. An `images` value in a page's metadata replaces
 * the file-based image Next would otherwise pick up, so leaving the brand
 * image as the default gave every page the same card.
 */
export function socialImagePath(path: string): string | null {
  const route = path.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  if ((staticPublicRoutes as readonly string[]).includes(route))
    return `${route === "/" ? "" : route}/opengraph-image`;
  const [, section, id, extra] = route.split("/");
  if (!id || extra) return null;
  if (imageSections.includes(section)) return `${route}/opengraph-image`;
  // A brief for one person carries that person's card.
  if (section === "direct") return `/team/${id}/opengraph-image`;
  // A published document carries the card of the page that lists it.
  if (section === "legal") return "/legal/opengraph-image";
  return null;
}

export function buildMetadata(page: PageSEO): Metadata {
  const url = canonicalUrl(page.path);
  const image = page.image ?? socialImagePath(page.path) ?? brand.ogImage;

  return {
    // The root layout's `title.template` appends ` · bpulse`. Appending it here
    // too renders "About · bpulse · bpulse".
    title: page.title,
    description: page.description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: page.title,
      description: page.description,
      url,
      siteName: brand.legalName,
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: page.title,
        },
      ],
      locale: "en_US",
      type: page.type ?? "website",
    },
    twitter: {
      card: "summary_large_image",
      title: page.title,
      description: page.description,
      images: [image],
    },
    robots: page.robots ?? indexable,
  };
}

/**
 * Search Console and Bing Webmaster verification. The owner sets the tokens
 * as environment variables; nothing is emitted when they are absent.
 */
function verification(): Metadata["verification"] {
  const google = process.env.GOOGLE_SITE_VERIFICATION;
  const bing = process.env.BING_SITE_VERIFICATION;
  if (!google && !bing) return undefined;
  return {
    ...(google ? { google } : {}),
    ...(bing ? { other: { "msvalidate.01": bing } } : {}),
  };
}

/** Default metadata for the root layout */
export const rootMetadata: Metadata = {
  title: {
    template: `%s${TITLE_SUFFIX}`,
    default: `${brand.name} · ${brand.tagline}`,
  },
  description: brand.description,
  metadataBase: new URL(brand.url),
  applicationName: brand.legalName,
  verification: verification(),
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/favicon.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [
      { url: "/apple-icon.png", type: "image/png", sizes: "180x180" },
    ],
  },
  openGraph: {
    title: brand.name,
    description: brand.description,
    url: brand.url,
    siteName: brand.legalName,
    locale: "en_US",
    type: "website",
    images: [
      {
        url: brand.ogImage,
        width: 1200,
        height: 630,
        alt: `${brand.name} · ${brand.tagline}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    images: [brand.ogImage],
  },
};
