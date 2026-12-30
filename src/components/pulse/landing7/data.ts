import { aboutNot, aboutOrigin } from "@/content/about";
import { bookingUrl } from "@/content/booking";
import { brand } from "@/config/brand";
import { capabilities } from "@/content/capabilities";
import { ladder, noDiscount } from "@/content/ladder";
import { activeOffer, offerEndLabel, offerPrice } from "@/content/launch-offer";
import { pricingIncluded } from "@/content/pricing";
import { studioKindLabel } from "@/content/products";
import { projects, projectStatusLabel, type ProjectEntry } from "@/content/projects";
import { readAfter, readSpecimen } from "@/content/read";
import { slicePage } from "@/content/slice";
import { specialists } from "@/content/specialists";

/* Every fact on the page is read from the content modules here. */

const rung = (id: string) => ladder.find((item) => item.id === id)!;
const sentence = (text: string, count: number) =>
  text.split(/(?<=\.)\s+/).slice(0, count).join(" ");

export const closePromise = `${readAfter.steps[1]} ${readAfter.steps[2]} ${readAfter.pledge}`;

/** The sample read's own "what we would look at first" points. */
export const lookFirst = readSpecimen.look.items;

const slice = rung("slice");
const check = rung("check");

export const scope = {
  name: slice.name,
  dek: slicePage.dek,
  meter: slice.meter,
  included: slicePage.in,
  excluded: slicePage.out,
  price: sentence(slice.body, 2).split(/(?<=\.)\s+/)[1] ?? "Fixed price, fixed scope.",
  handover: [pricingIncluded.items[4], pricingIncluded.items[5]],
};

export const situations = {
  slice: { meter: slice.meter.toLowerCase(), body: slice.body },
  check: { meter: check.meter.toLowerCase(), body: check.body },
};

/** A published engineering study for a capability: studies only, never a delivery. */
function studyFor(capabilityId: string, preferred: string[]) {
  const studies = projects.filter(
    (project) => project.status === "study" && project.capabilities.includes(capabilityId),
  );
  const pick = preferred.map((id) => studies.find((item) => item.id === id)).find(Boolean) ?? studies[0];
  return pick ? { scope: pick.scope, href: `/work/${pick.id}` } : null;
}
const involves = (id: string) => capabilities.find((item) => item.id === id)?.involves ?? "";

export const builds = [
  { id: "ai", name: "AI inside a real product", means: involves("ai"), study: studyFor("ai", ["myusta", "wearmeout"]) },
  { id: "web", name: "Web applications and SaaS", means: involves("web"), study: studyFor("web", ["fullscript", "magaloop"]) },
  { id: "mobile", name: "Mobile apps for iOS and Android", means: involves("mobile"), study: studyFor("mobile", ["dubizzle-motors", "mythos-archive"]) },
] as const;

export const founder = specialists.find((person) => person.name === aboutOrigin.signed)!;
export const founderWords = aboutOrigin.body[0];
export const notMarketplace = sentence(aboutNot[0], 1);
/** Engineers with a published photograph, for the hero's "read by" line. */
export const readers = ["aneeb", "fizza", "moiz"]
  .map((id) => specialists.find((item) => item.id === id && item.photo))
  .filter((item) => !!item);

export function prices(now: Date) {
  const offer = activeOffer(now);
  return {
    line: noDiscount.split(/(?<=\.)\s+/).slice(1, 3).join(" "),
    rows: ["read", "session", "check", "slice"].map((id) => {
      const item = rung(id);
      const cut = offerPrice(id, now);
      return {
        id,
        name: item.name,
        meter: item.meter,
        what: id === "read" ? sentence(brand.offers.read.description, 1) : sentence(item.body, id === "check" ? 2 : 1),
        price: cut ? cut.offer : item.price,
        was: cut ? cut.original : null,
        href: item.href,
      };
    }),
    offer: offer
      ? `Until ${offerEndLabel(offer)}, every paid engagement is ${offer.percent}% off. ${offer.terms[1]} ${offer.terms[2]}`
      : null,
  };
}

export const call = bookingUrl
  ? { href: bookingUrl, external: true }
  : { href: "/contact?way=call", external: false };
export const email = brand.contact.email;

/* ── The capability graph, the work shelf and the team ── */

const project = (id: string) => projects.find((item) => item.id === id);
export const statusOf = (item: ProjectEntry) =>
  studioKindLabel(item.id, item.kind, projectStatusLabel[item.status]);

export const shelf = ["myusta", "deepidv", "wearmeout", "sully", "olx-mall", "mythos-archive", "fullscript", "dubizzle-motors"]
  .map(project)
  .filter((item) => !!item);

export const everyone = specialists.map((item) => ({
  person: item,
  first: item.name.split(" ")[0],
  strong: item.focus.slice(0, 3).join(", "),
}));
