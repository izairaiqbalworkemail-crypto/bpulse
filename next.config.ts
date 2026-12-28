import type { NextConfig } from "next";

/**
 * Next injects inline `__next_f` / `__next_r` scripts on every page so React
 * can hydrate. `script-src 'self'` alone blocks those, so every onClick is
 * dead and only plain links work. Official path without per-request nonces
 * (nonces force dynamic rendering on every route): allow `'unsafe-inline'`
 * for our own hydration scripts, and `'unsafe-eval'` in development only
 * (React reconstruction / Turbopack). See Next CSP guide, "Without Nonces".
 */
const isDev = process.env.NODE_ENV !== "production";

/**
 * GA4 loads site-wide when the dedicated measurement id is set. Google Ads
 * origins stay closed unless an Ads conversion id is also set. The extra
 * origins are added at build time, so an unconfigured deployment keeps a
 * strict policy.
 */
const gaMeasurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
const googleAdsTagId = process.env.NEXT_PUBLIC_GOOGLE_TAG_ID;
const googleAnalyticsOn = Boolean(
  gaMeasurementId && /^G-[A-Z0-9]+$/.test(gaMeasurementId) && gaMeasurementId !== "G-2JPRENKQGL",
);
const googleAdsOn = Boolean(googleAdsTagId);
const googleTagOn = googleAnalyticsOn || googleAdsOn;
const googleScriptSrc = googleTagOn ? " https://www.googletagmanager.com" : "";
const googleConnectSrc = [
  googleAnalyticsOn
    ? "https://www.google-analytics.com https://region1.google-analytics.com https://*.google-analytics.com https://analytics.google.com https://*.analytics.google.com https://www.googletagmanager.com"
    : "",
  googleAdsOn
    ? "https://www.google-analytics.com https://region1.google-analytics.com https://analytics.google.com https://stats.g.doubleclick.net https://www.googleadservices.com https://googleads.g.doubleclick.net"
    : "",
]
  .filter(Boolean)
  .map((origins) => ` ${origins}`)
  .join("");
const googleImgSrc = [
  googleAnalyticsOn
    ? "https://www.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com"
    : "",
  googleAdsOn
    ? "https://www.googletagmanager.com https://www.googleadservices.com https://googleads.g.doubleclick.net"
    : "",
]
  .filter(Boolean)
  .map((origins) => ` ${origins}`)
  .join("");
const googleFrameSrc = googleAdsOn
  ? " https://www.googleadservices.com https://googleads.g.doubleclick.net"
  : "";

/**
 * Analytics is allowed only when it is enabled and the matching key is set, so
 * an unconfigured deployment keeps a strict, self-only policy.
 *
 * Without these origins the browser requests the scripts and then blocks them
 * from executing, which is why analytics recorded nothing even when the flag
 * was on. `NEXT_PUBLIC_*` is inlined at build time, so this is decided at build.
 */
function originOf(value: string | undefined): string {
  if (!value) return "";
  try {
    return new URL(value).origin;
  } catch {
    return "";
  }
}

/** PostHog serves its loader from `<region>-assets.i.posthog.com`. */
function posthogAssetsOf(host: string | undefined): string {
  const origin = originOf(host);
  return origin ? origin.replace(".i.posthog.com", "-assets.i.posthog.com") : "";
}

/**
 * Umami Cloud serves the script from cloud.umami.is but posts the payload to
 * gateway.umami.is. A self-hosted Umami posts to its own origin.
 */
function umamiGatewayOf(scriptUrl: string | undefined): string {
  const origin = originOf(scriptUrl);
  return origin === "https://cloud.umami.is" ? "https://gateway.umami.is" : origin;
}

function allow(origins: string[]): string {
  return origins.filter(Boolean).map((origin) => ` ${origin}`).join("");
}

const analyticsOn = process.env.NEXT_PUBLIC_ANALYTICS_DISABLED !== "1";
const umamiOrigin = analyticsOn
  ? originOf(process.env.NEXT_PUBLIC_UMAMI_SCRIPT_URL)
  : "";
const umamiGateway = analyticsOn
  ? umamiGatewayOf(process.env.NEXT_PUBLIC_UMAMI_SCRIPT_URL)
  : "";
const posthogOrigin = analyticsOn
  ? originOf(process.env.NEXT_PUBLIC_POSTHOG_HOST)
  : "";
const posthogAssets = analyticsOn
  ? posthogAssetsOf(process.env.NEXT_PUBLIC_POSTHOG_HOST)
  : "";

const analyticsScriptSrc = allow([umamiOrigin, posthogOrigin, posthogAssets]);
const analyticsConnectSrc = allow([
  umamiOrigin,
  umamiGateway,
  posthogOrigin,
  posthogAssets,
]);
const analyticsImgSrc = allow([umamiOrigin, posthogOrigin, posthogAssets]);

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}${googleScriptSrc}${analyticsScriptSrc}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob:${googleImgSrc}${analyticsImgSrc}`,
  "font-src 'self'",
  `connect-src 'self'${googleConnectSrc}${analyticsConnectSrc}`,
  `frame-src 'self'${googleFrameSrc}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  // WebKit otherwise upgrades local dev scripts and previews to HTTPS on the HTTP port.
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  // Isolated dev/E2E instances (see the Kept repo's E2E_DIST_DIR). Unset in
  // production, so the default `.next` is unchanged.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  async redirects() {
    // Keep interim study links working at the original project addresses.
    // These slugs are gone and the new ones are stable, so they are permanent.
    const legacy: Record<string, string> = {
      "verification-workflows": "deepidv",
      "clinical-workspace": "sully",
      "service-matching": "myusta",
      "print-on-demand": "wearmeout",
      "search-ready-publishing": "sba504",
      "dispensary-catalog": "fullscript",
      "parcel-routing": "olx-mall",
      "vehicle-marketplace": "dubizzle-motors",
      "wholesale-commerce": "magaloop",
      "recruiter-search": "boolerize",
      "project-logistics": "olx-mall",
      "project-third-app": "third-app",
    };
    const pages: Array<[string, string]> = [
      ["/how-we-work", "/how-it-works"],
      ["/rescue", "/missions/ship-the-last-twenty"],
      ["/team/ahmad", "/team"],
      ["/founder", "/team/aneeb"],
      ["/work-with", "/team"],
      ["/work-with/aneeb", "/team/aneeb"],
      ["/pulse-check", "/check"],
      // Old portfolio and founder aliases. These paths are not current routes.
      ["/aneeb", "/team/aneeb"],
      ["/about/aneeb", "/team/aneeb"],
      ["/about/founder", "/team/aneeb"],
      ["/team/founder", "/team/aneeb"],
      ["/portfolio/aneeb", "/team/aneeb"],
      ["/portfolio", "/work"],
      ["/projects", "/work"],
      ["/case-studies", "/work"],
      ["/about-us", "/about"],
      ["/company", "/about"],
    ];
    return [
      // The founder's GitHub website still points at this production alias.
      {
        source: "/",
        has: [{ type: "host", value: "bpulse-five.vercel.app" }],
        destination: "https://www.bpulse.dev/",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "bpulse-five.vercel.app" }],
        destination: "https://www.bpulse.dev/:path*",
        permanent: true,
      },
      ...Object.entries(legacy).map(([slug, to]) => ({
        source: "/work/" + slug,
        destination: to ? "/work/" + to : "/work",
        permanent: true,
      })),
      // Older study URLs used a `project-` prefix. Renamed slugs above win first.
      {
        source: "/work/project-:slug",
        destination: "/work/:slug",
        permanent: true,
      },
      ...pages.map(([source, destination]) => ({
        source,
        destination,
        permanent: true,
      })),
    ];
  },
  outputFileTracingIncludes: {
    "/*": [
      "./src/lib/legal/fonts/**/*",
      "./public/bpulse-brand/identity/bpulse-mark-1024.png",
      "./public/logo.png",
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
