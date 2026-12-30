import { aboutOrigin } from "@/content/about";
import { bookingUrl } from "@/content/booking";
import { brand } from "@/config/brand";
import { ladder } from "@/content/ladder";
import { activeOffer, offerEndLabel, offerPrice } from "@/content/launch-offer";
import { getProject } from "@/content/projects";
import { readSpecimen } from "@/content/read";
import { slicePage } from "@/content/slice";
import { specialists } from "@/content/specialists";

const rung = (id: string) => ladder.find((item) => item.id === id)!;
/** The sample read's own "what we would look at first" points. */
export const lookFirst = readSpecimen.look.items;

/** Engineers with a published photograph, for the hero's "read by" line. */
export const readers = ["aneeb", "fizza", "moiz"]
  .map((id) => specialists.find((item) => item.id === id && item.photo))
  .filter((item) => !!item);

const slice = rung("slice");
export const scope = {
  name: slice.name,
  dek: slicePage.dek,
  meter: slice.meter,
  included: slicePage.in,
  excluded: slicePage.out,
  price: "Fixed price, fixed scope.",
};
export const founder = specialists.find((person) => person.name === aboutOrigin.signed)!;
export const founderWords = aboutOrigin.body[0];
export function prices(now: Date) {
  const offer = activeOffer(now);
  return {
    rows: ["read", "session", "check", "slice"].map((id) => {
      const item = rung(id);
      const cut = offerPrice(id, now);
      return {
        id,
        name: item.name,
        meter: item.meter,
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

export const shelf = [
  "myusta",
  "deepidv",
  "wearmeout",
  "sully",
  "olx-mall",
  "mythos-archive",
  "fullscript",
  "dubizzle-motors",
]
  .map(getProject)
  .filter((project) => project.status === "study");

export { specialists as everyone };
