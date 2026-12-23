import {aboutBeliefs,aboutWhat} from "./about";
export const studioOpening=aboutWhat.dek;
export const studioBeliefs=aboutBeliefs.map(b=>({...b,body:b.proof,example:b.proof,lot:b.mark}));

export const crewBeliefs = [
  {
    statement: "Never a candidate fee at any stage",
    body: "Fake application-fee scams are common in this market. We do not charge them. We say so in public.",
    example: "Written on /careers and here. If someone asks you to pay to apply, it is not us.",
    href: "/careers",
    lot: "Careers",
  },
  {
    statement: "No multiple-choice pass/fail gate",
    body: "A quiz is not a standard. The gates are a written diagnostic, live interview, paid work sample, peer review, and supervised client work.",
    example: "The five gates are published on this page. None of them is a multiple-choice pass/fail screen.",
    href: "/standard",
    lot: "The standard",
  },
  {
    statement: "Nobody client-facing before Gate 4",
    body: "No exceptions for urgency. Ninety days on live work, under supervision, before a name goes on a Close.",
    example: "Gate 4 is the expensive one. That is why it is the credible one.",
    href: "/standard",
    lot: "Gate 4",
  },
] as const;
