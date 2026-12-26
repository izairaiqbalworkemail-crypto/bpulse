/**
 * Everything the rebuilt industries index shows, derived from the public
 * content model. No count, price or name is typed here.
 */
import { bookingUrl } from "@/content/booking";
import { capabilities } from "@/content/capabilities";
import { industryCopy } from "@/content/discover";
import { publishedIndustries, technologyHref } from "@/content/knowledge";
import { findProject, type ProjectEntry } from "@/content/projects";
import { findSpecialist } from "@/content/specialists";
import type { Specialist } from "@/content/types";

export const REVIEW_HREF = "/read";
export const REVIEW_LABEL = "Get a free project review";
export const CALL_HREF = bookingUrl ?? "/contact?way=call";
export const CALL_LABEL = "Book a call";

/** What a study is, said once on the page. */
export const STUDY_LINE =
  "Most records here are engineering studies: each describes a pattern, not a client delivery.";

export const plural = (n: number, one: string, many = one + "s") =>
  `${n} ${n === 1 ? one : many}`;

export type FieldCase = {
  problem: string;
  answer: string;
  project: ProjectEntry;
};

export type Field = {
  id: string;
  name: string;
  short: string;
  href: string;
  records: number;
  situation: string;
  cases: FieldCase[];
  capabilities: { id: string; name: string; href: string }[];
  stack: { name: string; href?: string }[];
  people: Specialist[];
};

export const fields: Field[] = publishedIndustries.map((industry) => {
  const copy = industryCopy[industry.id];
  const cases = (copy?.problems ?? []).flatMap((problem) => {
    const project = findProject(problem.projects[0]);
    return problem.short && project
      ? [{ problem: problem.title, answer: problem.short, project }]
      : [];
  });
  return {
    id: industry.id,
    name: industry.name,
    short: industry.short,
    href: industry.href,
    records: industry.projects.length,
    situation: copy?.lede ?? "",
    cases: cases.slice(0, 3),
    capabilities: industry.capabilities
      .slice(0, 4)
      .map((c) => ({ id: c.id, name: c.need, href: c.href })),
    stack: industry.technologies
      .map((name) => ({ name, href: technologyHref(name) }))
      .filter((t) => t.href)
      .slice(0, 4),
    people: industry.relevantPeople
      .map((id) => findSpecialist(id))
      .filter((p): p is Specialist => Boolean(p))
      .slice(0, 3),
  };
});

/**
 * The problem each capability stands for on the hero switchboard: one entry
 * from that capability's own `practice` list, chosen by position.
 */
const practiceIndex: Record<string, number> = {
  ai: 2,
  agents: 2,
  saas: 0,
  web: 1,
  mobile: 1,
  cloud: 1,
  devops: 2,
  security: 1,
  seo: 0,
  integrations: 1,
  architecture: 0,
};

export type Travelling = {
  id: string;
  /** The problem in two words, from the capability's practice list. */
  label: string;
  /** The capability, as the studio names it. */
  name: string;
  /** The problem, as a buyer would ask it. */
  question: string;
  href: string;
  /** Field id → project records in that field that involve it. */
  inField: Record<string, number>;
  fieldCount: number;
  records: number;
};

/** Engineering problems ordered by how many fields they appear in. */
export const travelling: Travelling[] = capabilities
  .map((capability) => {
    const inField: Record<string, number> = {};
    for (const industry of publishedIndustries) {
      const n = industry.projects.filter((p) =>
        p.capabilities.includes(capability.id),
      ).length;
      if (n) inField[industry.id] = n;
    }
    const counts = Object.values(inField);
    return {
      id: capability.id,
      label: capability.practice[practiceIndex[capability.id] ?? 0] ?? capability.need,
      name: capability.need,
      question: capability.question,
      href: capability.href,
      inField,
      fieldCount: counts.length,
      records: counts.reduce((a, b) => a + b, 0),
    };
  })
  .filter((p) => p.fieldCount >= 2)
  .sort((a, b) => b.fieldCount - a.fieldCount || b.records - a.records);

/**
 * The same problems for the list under the explorer, with the four a buyer
 * outside these fields most often recognises first. The rest keep their order.
 */
const lead = ["security", "saas", "integrations", "ai"];
export const travellingList: Travelling[] = [
  ...lead.flatMap((id) => travelling.filter((p) => p.id === id)),
  ...travelling.filter((p) => !lead.includes(p.id)),
];

/** The plain data the hero switchboard needs (it runs in the browser). */
export const board = {
  fields: fields.map((f) => ({ id: f.id, short: f.short, records: f.records })),
  problems: travelling.map((p) => ({
    id: p.id,
    name: p.label,
    href: p.href,
    inField: p.inField,
    fieldCount: p.fieldCount,
  })),
};
export type BoardData = typeof board;

export const totalRecords = fields.reduce((n, f) => n + f.records, 0);
