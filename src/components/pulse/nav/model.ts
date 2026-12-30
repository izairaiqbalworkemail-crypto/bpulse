/**
 * The navigation model. One short description of the site, read by the bar,
 * its two panels, the small-screen menu and the footer.
 *
 * The bar carries five destinations. Everything else is reached through the
 * index page it belongs to. Every count is derived from the public content
 * modules: nothing here is a literal count, and nothing reads the internal
 * register.
 */
import { capabilities } from "@/content/capabilities";
import { DISCOVERY_PAGES_LIVE, stats } from "@/content/knowledge";
import { ladder } from "@/content/ladder";
import { projects, projectStatusLabel } from "@/content/projects";
import { projectArtwork } from "@/components/pulse/projectArtwork";
import { productPath, products } from "@/content/products";

export type NavLink = { label: string; href: string };
export type NavItem = NavLink & {
  id: string;
  /** Which designed panel the item opens on a wide screen, if any. */
  panel?: "work" | "services";
  /** Paths, besides its own, that light the item up. */
  owns: string[];
};

const discovery: NavLink[] = DISCOVERY_PAGES_LIVE
  ? [
      { label: "Industries", href: "/industries" },
      { label: "Technologies", href: "/technologies" },
    ]
  : [];

/** The bar, left to right. */
export const navItems: NavItem[] = [
  { id: "work", label: "Work", href: "/work", panel: "work", owns: ["/lab", "/products"] },
  {
    id: "services",
    label: "Services",
    href: "/services",
    panel: "services",
    owns: ["/missions", ...discovery.map((l) => l.href), "/match", "/vibe-code-cleanup"],
  },
  { id: "people", label: "People", href: "/team", owns: ["/direct"] },
  {
    id: "pricing",
    label: "Pricing",
    href: "/pricing",
    owns: ladder.map((rung) => rung.href).filter((href) => href !== "/how-it-works"),
  },
  { id: "about", label: "About", href: "/about", owns: ["/standard", "/how-it-works"] },
];

/** Whether a path belongs to an item, for the bar's current-page state. */
export function itemOwnsPath(item: NavItem, pathname: string) {
  return [item.href, ...item.owns].some(
    (href) => pathname === href || pathname.startsWith(`${href}/`)
  );
}

/* ── Work panel: three covers and the way to all of it ─────────────────── */

export const workTiles = projects
  .filter((p) => p.featured)
  .map((p) => ({ project: p, art: projectArtwork(p) }))
  .filter((entry) => entry.art.src)
  .sort((a, b) => Number(b.art.editorial) - Number(a.art.editorial))
  .slice(0, 3)
  .map(({ project, art }) => ({
    id: project.id,
    label: project.name,
    href: `/work/${project.lotSlug}`,
    src: art.src as string,
    note: `${projectStatusLabel[project.status]} · ${project.industry}`,
  }));

export const workAll = { count: stats.projects, label: "All projects", href: "/work" };

export const workQuiet: NavLink[] = [
  { label: "Products", href: "/products" },
  ...products.map((product) => ({ label: product.name, href: productPath(product.slug) })),
  { label: "Proof lab", href: "/lab" },
];

/* ── Services panel: four capabilities, the cleanup service, then the rest ─ */

const leadServices = ["ai", "web", "mobile", "cloud"];
const tones = ["mist", "mint", "coral", "tint", "mist"] as const;

const picked = leadServices
  .map((id) => capabilities.find((c) => c.id === id))
  .filter((c) => c !== undefined);

const cleanup = { label: "Vibe Code Cleanup", href: "/vibe-code-cleanup" };

export const serviceTiles = [
  ...(picked.length === 4 ? picked : capabilities.slice(0, 4)).map((c, index) => ({
    id: c.id,
    label: c.need,
    href: c.href,
    tone: tones[index],
  })),
  { id: "cleanup", label: cleanup.label, href: cleanup.href, tone: tones[4] },
];

export const servicesAll: NavLink = {
  label: `All ${stats.capabilities} services`,
  href: "/missions",
};

export const servicesQuiet: NavLink[] = [
  ...discovery,
  { label: "Find your engineer", href: "/match" },
];

/** The menu's second line: what the five large items do not cover. */
export const menuQuiet: NavLink[] = [
  cleanup,
  ...discovery,
  ...workQuiet,
  { label: "Find your engineer", href: "/match" },
  { label: "Contact", href: "/contact" },
];

/* ── Footer ─────────────────────────────────────────────────────────────── */

export const footerLinks: NavLink[] = [
  ...navItems.map(({ label, href }) => ({ label, href })),
  cleanup,
  { label: "Products", href: "/products" },
  { label: "Careers", href: "/careers" },
  { label: "Contact", href: "/contact" },
  { label: "MVP cost calculator", href: "/tools/mvp-cost" },
  { label: "Build vs buy", href: "/tools/build-vs-buy" },
  { label: "Guides", href: "/guides" },
  ...discovery,
];

export const footerLegal: NavLink[] = [
  { label: "Legal", href: "/legal" },
  { label: "Privacy", href: "/legal/privacy-policy" },
  { label: "Terms", href: "/legal/terms" },
  { label: "Security", href: "/security" },
  { label: "Notices", href: "/notices" },
];
