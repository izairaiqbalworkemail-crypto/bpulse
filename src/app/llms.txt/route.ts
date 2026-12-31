import { brand } from "@/config/brand";
import { capabilities } from "@/content/capabilities";
import { publishedIndustries, publishedTechnologies } from "@/content/knowledge";
import { guides } from "@/content/guides";
import { ladder } from "@/content/ladder";
import { productPath, products, releaseLabel } from "@/content/products";
import { missions } from "@/content/missions";

export const revalidate = 86400;

function href(path: string): string {
  return path.startsWith("http") ? path : `${brand.url}${path}`;
}

function item(name: string, path: string, note?: string): string {
  const link = `- [${name}](${href(path)})`;
  return note ? `${link}: ${note}` : link;
}

/**
 * A Markdown index for AI assistants and answer engines. This is an
 * experimental resource, not a ranking mechanism: no search engine has
 * committed to reading it. It exists so a model can state what the studio
 * does and charges without guessing, and it says plainly what the site does
 * not claim.
 *
 * Every name, price and count is read from the content modules. Links use
 * Markdown `[name](url)` form so Lighthouse and other auditors count them.
 */
export function GET() {
  const offers = ladder
    .map((rung) => item(rung.name, rung.href, `${rung.price} (${rung.meter}). ${rung.body}`))
    .join("\n");

  const body = `# ${brand.legalName} (${brand.name})

> ${brand.description}

## Company facts
- Legal name: ${brand.legalName}
- Short name: ${brand.name}
- Website: [${brand.name}](${brand.url})
- Location: ${brand.address.street}, ${brand.address.region}, ${brand.address.countryName}
- Contact: [${brand.contact.email}](mailto:${brand.contact.email})
- Business type: independent engineering studio

## What we do
We build AI applications and AI workflow automation, custom web applications, mobile apps and SaaS platforms; we build first releases at a fixed price; we review codebases that will not ship; and we support products after launch. We do not do brand or product design, and we say so when a project needs a designer.

Engineering disciplines: ${capabilities.map((c) => c.need).join("; ")}.

Industries: ${publishedIndustries.map((i) => i.name).join("; ")}.

Technologies: ${publishedTechnologies.map((t) => t.name).join(", ")}.

Problem-focused services: ${missions.map((m) => m.name).join("; ")}.

## Published prices (USD, the same for every client)
${offers}

## Key pages
${item("Home", "/", "studio homepage")}
${item("Services", "/services", "engineering disciplines")}
${item("Services by product need", "/missions", "problem-focused services")}
${item("Work library", "/work", "engineering studies and studio products")}
${item("Products", "/products", "the company product portfolio")}
${products.map((product) => item(product.name, productPath(product.slug), `${releaseLabel[product.release]}. ${product.line}`)).join("\n")}
${item("Pricing", "/pricing", "published prices")}
${item("Process", "/how-it-works", "how a project runs")}
${item("Team", "/team", "specialist profiles")}
${item("Guides", "/guides", "engineering guides, worked examples and checklists")}
${item("Start a project", "/start", "project enquiry")}
${item("Free written review", "/read", "The Read")}

## Engineering guides
${guides.map((guide) => item(guide.h1, `/guides/${guide.slug}`, guide.description)).join("\n")}

## Free tools
${item("MVP cost calculator", "/tools/mvp-cost", "first-release cost estimate")}
${item("Build versus buy", "/tools/build-vs-buy", "compare building with buying")}

## Free resources
${item("AI evaluation set template", "/resources/ai-evaluation-set-template.jsonl", "40 cases in JSONL")}

## What this site does not claim
- Most entries in the work library are engineering studies. A study describes how a kind of product is engineered; it is not a statement that the studio built that product for the named company.
- There are no published client reviews, ratings, awards or certifications.
- The studio does not sell staff augmentation or hourly developers. It sells fixed-scope projects and monthly support.
- No project page states a percentage improvement or a client result.

## How to verify
${item("Sitemap", "/sitemap.xml")}
${item("Robots", "/robots.txt")}
`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}
