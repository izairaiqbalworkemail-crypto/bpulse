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
 * The Google tag is only loaded on /thank-you, and only when the owner has set
 * the Ads conversion id. The extra origins are added at build time, so an
 * unconfigured deployment keeps a strict, self-only policy.
 */
const googleTagId = process.env.NEXT_PUBLIC_GOOGLE_TAG_ID;
const googleScriptSrc = googleTagId ? " https://www.googletagmanager.com" : "";
const googleConnectSrc = googleTagId
  ? " https://www.google-analytics.com https://region1.google-analytics.com https://analytics.google.com https://stats.g.doubleclick.net https://www.googleadservices.com https://googleads.g.doubleclick.net"
  : "";
const googleImgSrc = googleTagId
  ? " https://www.googletagmanager.com https://www.googleadservices.com https://googleads.g.doubleclick.net"
  : "";
const googleFrameSrc = googleTagId
  ? " https://www.googleadservices.com https://googleads.g.doubleclick.net"
  : "";

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}${googleScriptSrc}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob:${googleImgSrc}`,
  "font-src 'self'",
  `connect-src 'self'${googleConnectSrc}`,
  `frame-src 'self'${googleFrameSrc}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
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
    ];
    return [
      ...Object.entries(legacy).map(([slug, to]) => ({
        source: "/work/" + slug,
        destination: to ? "/work/" + to : "/work",
        permanent: true,
      })),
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
