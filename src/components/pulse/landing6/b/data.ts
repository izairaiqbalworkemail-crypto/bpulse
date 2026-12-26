import { brand } from "@/config/brand";
import { aboutNot, aboutOrigin, aboutWhere } from "@/content/about";
import { bookingUrl } from "@/content/booking";
import { capabilities, needs } from "@/content/capabilities";
import { publishedTechnologies, type TechnologyGroup } from "@/content/knowledge";
import { ladder, noDiscount, type LadderRung } from "@/content/ladder";
import { activeOffer, offerEndLabel, offerPrice } from "@/content/launch-offer";
import { pricingExcluded, pricingLadder, pricingQuestions, pricingRoute } from "@/content/pricing";
import { findProject } from "@/content/projects";
import { readAfter, readWhy } from "@/content/read";
import { seoCopy } from "@/content/seo-copy";
import { serviceLines } from "@/content/services";
import { specialists } from "@/content/specialists";

/*
  Episodes 6 to 9. Every name, strength, technology, count, price and answer
  below is read from the content modules. The hand-written lines are the
  episodes' own headings and the discipline names of the capability map.
*/

const sentences = (text: string) => text.match(/[^.]+\./g)?.map((part) => part.trim()) ?? [text];
const rung = (id: string) => ladder.find((item) => item.id === id) ?? ladder[0];

/** A rung's price, split so a ticket can set the unit on its own line. */
function priceOf(id: LadderRung["id"], now: Date) {
  const item = rung(id);
  const offer = offerPrice(id, now);
  const split = (value: string) => {
    const unit = / per month$/.test(value) ? "per month" : "";
    return { amount: value.replace(/ per month$/, ""), unit };
  };
  const live = split(offer ? offer.offer : item.price);
  return { amount: live.amount, unit: live.unit, was: offer ? split(offer.original).amount : null };
}

/* ── 06 The people ─────────────────────────────────────────────────────── */

export type PersonCard = {
  id: string;
  name: string;
  first: string;
  role: string;
  strengths: string[];
  stack: string[];
  bring: string;
  href: string;
};

export function peopleData() {
  const known = new Set(specialists.map((person) => person.id));
  const people: PersonCard[] = specialists.map((person) => ({
    id: person.id,
    name: person.name,
    first: person.name.split(/\s+/)[0],
    role: person.role,
    strengths: person.focus.slice(0, 3),
    stack: person.stack.slice(0, 3),
    bring: person.writeAbout,
    href: `/team/${person.id}`,
  }));
  const founder = specialists.find((person) => person.name === aboutOrigin.signed);
  return {
    /* "We are not a marketplace. You do not get a résumé and a calendar link." (about.ts) */
    head: { title: sentences(aboutNot[0])[0], lede: sentences(aboutNot[0])[1] },
    /* The founder's own paragraph from the About page, quoted whole and signed as it is there. */
    note: founder
      ? { text: aboutOrigin.body[0], name: aboutOrigin.signed, role: founder.role, place: aboutWhere[0].fact.split(",")[0], id: founder.id, href: "/about" }
      : null,
    people,
    needs: needs.map((need) => ({
      id: need.id,
      label: need.need,
      people: need.people.filter((id) => known.has(id)),
    })),
  };
}
export type PeopleData = ReturnType<typeof peopleData>;

/* ── 07 What we build ──────────────────────────────────────────────────── */

const disciplineDefs: {
  id: string;
  name: string;
  service: string | null;
  capability: string | null;
  need: string | null;
  groups: TechnologyGroup[];
}[] = [
  { id: "ai", name: "AI and language models", service: "ai-applications", capability: "ai", need: null, groups: ["AI"] },
  {
    id: "web",
    name: "Web applications and SaaS",
    service: "web-applications",
    capability: "web",
    need: null,
    groups: ["Frontend", "Backend", "Data"],
  },
  { id: "mobile", name: "Mobile", service: "mobile-applications", capability: "mobile", need: null, groups: ["Mobile"] },
  { id: "cloud", name: "Cloud and operations", service: null, capability: "cloud", need: null, groups: ["Cloud", "DevOps"] },
  { id: "rescue", name: "Rescue and audits", service: "rescue-audit", capability: null, need: "existing", groups: [] },
];

const groupOrder: TechnologyGroup[] = ["AI", "Frontend", "Backend", "Mobile", "Data", "Cloud", "DevOps"];

export function buildData(now: Date) {
  const groups = groupOrder
    .map((group) => ({
      id: group,
      items: publishedTechnologies
        .filter((tech) => tech.group === group)
        .map((tech) => ({
          id: tech.id,
          name: tech.name,
          href: tech.href,
          projects: tech.projects.length,
          people: tech.people.length,
        })),
    }))
    .filter((group) => group.items.length > 0);

  const disciplines = disciplineDefs.map((def) => {
    const service = serviceLines.find((line) => line.id === def.service);
    const capability = capabilities.find((item) => item.id === def.capability);
    const need = needs.find((item) => item.id === def.need);
    const example = findProject(service?.evidence[0] ?? capability?.focus ?? "");
    const start = rung(service?.startsAt ?? capability?.ladderId ?? "read");
    /* Its technology groups, plus whatever its example record names. */
    const tech = publishedTechnologies
      .filter((item) => def.groups.includes(item.group) || example?.technologies.includes(item.name))
      .map((item) => item.id);
    return {
      id: def.id,
      name: def.name,
      practice: (capability?.practice ?? need?.practice ?? []).slice(0, 3),
      covers: service?.summary ?? capability?.involves ?? "",
      tech,
      groups: groups.filter((group) => group.items.some((item) => tech.includes(item.id))).map((group) => group.id),
      example: example
        ? {
            name: example.name,
            href: `/work/${example.id}`,
            kind: example.kind === "practice" ? "Engineering study" : "Studio project",
            scope: example.scope,
          }
        : null,
      start: { name: start.name, meter: start.meter, href: start.href, ...priceOf(start.id, now) },
    };
  });

  /* "We are engineers. If you need a brand or a product designer, we will say so and help you find one." (pricing.ts) */
  const engineers = sentences(pricingExcluded[0].body);
  return {
    head: { title: engineers[0].replace(/^(\S+ \S+) /, "$1|").split("|"), lede: engineers[1] },
    disciplines,
    groups,
  };
}
export type BuildData = ReturnType<typeof buildData>;

/* ── 08 Prices in the open ─────────────────────────────────────────────── */

/** Which sentence of the published description says what the buyer receives. */
const receives: Record<LadderRung["id"], () => string> = {
  read: () => sentences(pricingLadder[0]?.body ?? "")[1] ?? "",
  session: () => sentences(rung("session").body)[1],
  check: () => sentences(rung("check").body)[1],
  slice: () => sentences(rung("slice").body)[0],
  close: () => sentences(rung("close").body)[1],
  standing: () => rung("standing").body,
};

export function pricesData(now: Date) {
  const offer = activeOffer(now);
  const rule = sentences(noDiscount);
  return {
    /* "These are the prices. They are published and the same for everyone. We do not quote differently depending on who is asking…" */
    head: { title: rule[0].replace(/^(\S+ \S+) /, "$1|").split("|"), lede: `${rule[1]} ${rule[2].replace(/, and any offer.*$/, ".")}` },
    /* The offer, said here once more and nowhere else below the hero. */
    offer: offer
      ? `Until ${offerEndLabel(offer)}, every paid engagement agreed in writing is ${offer.percent}% off. ${offer.terms[2]}`
      : null,
    tickets: ladder.map((item) => ({
      id: item.id,
      name: item.name,
      receive: receives[item.id](),
      meter: item.meter,
      href: item.href,
      ...priceOf(item.id, now),
    })),
    /* "Where are you now?": the published route, one situation per rung. */
    routes: pricingRoute.map((route, index) => ({
      id: ladder[index].id,
      label: route.if.replace(/\. Start here\.$/, "").replace(/\.$/, ""),
    })),
    principles: [
      { id: "credit", text: sentences(pricingQuestions[0].a).slice(0, 2).join(" ") },
      { id: "cheap", text: aboutNot[2] },
    ],
  };
}
export type PricesData = ReturnType<typeof pricesData>;

/* ── 09 Questions and the free project review ──────────────────────────── */

export function closingData() {
  const read = rung("read");
  return {
    /* "Then we stop." and why the read is free, both from read.ts. */
    head: { title: `One read. ${readAfter.heading}`, lede: sentences(readWhy.body)[1] },
    faq: (
      seoCopy["/"].faq ?? pricingQuestions.map((item) => ({ question: item.q as string, answer: item.a as string }))
    ).slice(0, 4),
    review: {
      price: read.price,
      meter: read.meter,
      /* What happens after the brief is sent, and the pledge that goes with it. */
      after: [...readAfter.steps],
      pledge: readAfter.pledge,
    },
    primary: { label: "Get a free project review", href: "/read" },
    call: { label: "Book a call", href: bookingUrl ?? "/contact?way=call", external: Boolean(bookingUrl) },
    email: brand.contact.email,
  };
}
export type ClosingData = ReturnType<typeof closingData>;
