import type { Specialist } from "@/content/types";
import { affiliationOf, introductionFor } from "@/content/specialists";
import {
  capabilitiesForPerson,
  offerForCapability,
} from "@/content/capabilities";
import { firstNameOf, socialLinks } from "./data";
import { portfolioFor } from "./portfolio";

// Send the chat only public material from the current portfolio.
export function guideFor(person: Specialist) {
  const { id, name, bio, focus, stack, domains, writeAbout, philosophy } =
    person;
  const topics: Record<string, string> = {
    aneeb: "Where should a person review an AI decision?",
    aleena: "How would vector search fit my product?",
    fizza: "Can we add AI to an existing Rails app?",
    hamza: "What should we document for an API handover?",
    hassan: "How do we plan a safer release?",
    kamran: "Where does our release actually break?",
    madiha: "How can we measure leads from search?",
    mehak: "How do we define access for different roles?",
    moiz: "What if the screen and API disagree?",
    najiullah: "How can I check the quality of AI answers?",
    zaira: "How do we connect a CRM to our app?",
  };
  return {
    id,
    name,
    bio,
    focus,
    stack,
    domains,
    writeAbout,
    philosophy,
    topic: topics[id] ?? "What should I send?",
    first: firstNameOf(person),
    links: socialLinks(person),
    email: person.email,
    relationship: affiliationOf(person),
    intro: introductionFor(person),
    work: portfolioFor(person).map(({ project, credit }) => ({
      id: project.id,
      name: project.name,
      scope: project.scope,
      steps: project.work,
      outcome: project.outcome,
      credit,
      tools: project.technologies,
    })),
    services: capabilitiesForPerson(person.id).map((c) => {
      const offer = offerForCapability(c.id);
      return {
        name: c.need,
        url: c.href,
        question: c.question,
        deliverable: c.handover,
        price: offer.price,
        offer: offer.name,
        href: offer.href + "?person=" + id + "&capability=" + c.id,
      };
    }),
  };
}
export type Guide = ReturnType<typeof guideFor>;
