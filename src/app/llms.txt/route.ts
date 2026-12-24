import { brand } from "@/config/brand";
import { capabilities } from "@/content/capabilities";
import { publishedIndustries, publishedTechnologies } from "@/content/knowledge";
import { ladder } from "@/content/ladder";
import { missions } from "@/content/missions";

export const revalidate = 86400;

/**
 * A plain-text index for AI assistants and answer engines. This is an
 * experimental resource, not a ranking mechanism: no search engine has
 * committed to reading it. It exists so a model can state what the studio
 * does and charges without guessing, and it says plainly what the site does
 * not claim.
 *
 * Every name, price and count is read from the content modules.
 */
export function GET() {
  const offers = ladder
    .map((rung) => `- ${rung.name}: ${rung.price} (${rung.meter}). ${rung.body}`)
    .join("\n");

  const body = `# ${brand.legalName} (${brand.name})

> ${brand.description}

## Company facts
- Legal name: ${brand.legalName}
- Short name: ${brand.name}
- Website: ${brand.url}
- Location: ${brand.address.street}, ${brand.address.region}, ${brand.address.countryName}
- Contact: ${brand.contact.email}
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
- Home: ${brand.url}/
- Services: ${brand.url}/services
- Services by product need: ${brand.url}/missions
- Work library: ${brand.url}/work
- Pricing: ${brand.url}/pricing
- Process: ${brand.url}/how-it-works
- Team: ${brand.url}/team
- Guides: ${brand.url}/guides
- Start a project: ${brand.url}/start
- Free written review: ${brand.url}/read

## Free tools
- MVP cost calculator: ${brand.url}/tools/mvp-cost
- Build versus buy: ${brand.url}/tools/build-vs-buy

## Free resources
- AI evaluation set template, 40 cases in JSONL: ${brand.url}/resources/ai-evaluation-set-template.jsonl

## What this site does not claim
- Most entries in the work library are engineering studies. A study describes how a kind of product is engineered; it is not a statement that the studio built that product for the named company.
- There are no published client reviews, ratings, awards or certifications.
- The studio does not sell staff augmentation or hourly developers. It sells fixed-scope projects and monthly support.
- No project page states a percentage improvement or a client result.

## How to verify
- Sitemap: ${brand.url}/sitemap.xml
- Robots: ${brand.url}/robots.txt
`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}