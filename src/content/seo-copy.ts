/**
 * Search copy for every public page: the title and description a searcher
 * sees in the results, the page heading, one opening sentence and, on the
 * pages a buyer decides on, a few plain questions and answers.
 *
 * Rules this file keeps (the test beside it enforces them):
 *  - Names, counts and prices come from the content modules. None is typed.
 *  - A study describes an engineering pattern. Nothing here says the studio
 *    built a product for a named company, and nothing here is a result, a
 *    ranking, a rating, an award or a promise.
 *  - A person's entry uses only the name and role on the public profile.
 *  - No two pages share a title or a description.
 *
 * The keyword theme behind each page is in docs/SEO-PLAN.md. Six themes
 * were added on top of it, each on the one page whose content supports it:
 *  - AI product engineering: `/`.
 *  - LLM and RAG development: `/missions/ai`, `/technologies/llms`, `/technologies/rag`.
 *  - Local language models: `/technologies/llms`, and only while a
 *    specialist lists it as a focus (see `localModels`).
 *  - Taking AI features to production: `/missions/ai`, `/missions/model-in-the-product`.
 *  - MVP development: `/first-slice`.
 *  - Hiring engineers for a product: `/team`. The studio sells fixed scope
 *    and monthly support, not staff by the hour, and the copy says so.
 */
import type { Metadata } from "next";
import { brand } from "@/config/brand";
import {
  TITLE_SUFFIX,
  buildMetadata,
  type StaticPublicRoute,
} from "@/lib/seo";
import { capabilities, type Capability } from "./capabilities";
import { industryCopy, technologyCopy } from "./discover";
import { guides, type Guide } from "./guides";
import { publicDocuments } from "./documents";
import {
  publishedIndustries,
  publishedTechnologies,
  stats,
  type Industry,
  type Technology,
} from "./knowledge";
import { closeRange, ladder, ladderPrices, money, type LadderRung } from "./ladder";
import { missions, type Mission } from "./missions";
import { pricingQuestions } from "./pricing";
import { productBySlug } from "./products";
import { projects, type ProjectEntry } from "./projects";
import { secondChairQuestions } from "./second-chair";
import { specialists } from "./specialists";
import type { Specialist } from "./types";

export type SeoFaq = { question: string; answer: string };

export type SeoCopy = {
  /** Without the brand suffix. The root layout appends it. */
  title: string;
  /** The line under the title in a search result. */
  description: string;
  /** The one page heading. */
  h1: string;
  /** One sentence under the heading. */
  intro: string;
  /** Shown on the page and, only then, emitted as FAQPage data. */
  faq?: SeoFaq[];
};

/* ── Limits ─────────────────────────────────────────────────────────────── */

/** A result title is cut near 60 characters, and the suffix counts. */
export const TITLE_MAX = 60 - TITLE_SUFFIX.length;
export const DESCRIPTION_MIN = 120;
export const DESCRIPTION_MAX = 158;

/** The first candidate that fits the title limit. The last one is the floor. */
function fitTitle(...candidates: string[]): string {
  return (
    candidates.find((c) => c.length <= TITLE_MAX) ??
    candidates[candidates.length - 1]
  );
}

type Part = string | false | undefined;

/**
 * Builds a description from sentences in order of importance. A sentence
 * that would overflow the limit is skipped and the next one is tried, so the
 * result is always whole sentences. A list of sentences is a set of
 * alternatives: the first one that fits is used and the rest are dropped.
 */
function compose(...parts: (Part | Part[])[]): string {
  let out = "";
  const add = (sentence: Part) => {
    if (!sentence) return false;
    const next = out ? `${out} ${sentence}` : sentence;
    if (next.length > DESCRIPTION_MAX) return false;
    out = next;
    return true;
  };
  for (const part of parts) {
    if (Array.isArray(part)) part.some(add);
    else add(part);
  }
  return out;
}

const list = (items: string[]) =>
  items.length <= 1
    ? items.join("")
    : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

const sentences = (text: string) => text.match(/[^.!?]+[.!?]+/g)?.map((s) => s.trim()) ?? [text];

/** "Applied AI" becomes "applied AI". "SaaS" and "APIs" are left alone. */
const lowerFirst = (text: string) =>
  /^[A-Z][a-z]/.test(text) && !/^[A-Z][a-z]+[A-Z]/.test(text)
    ? text.charAt(0).toLowerCase() + text.slice(1)
    : text;

/* ── Published names and prices ─────────────────────────────────────────── */

const rung = (id: LadderRung["id"]) => ladder.find((r) => r.id === id)!;
const read = rung("read");
const session = rung("session");
const check = rung("check");
const slice = rung("slice");
const close = rung("close");
const support = rung("standing");

const price = {
  session: money(ladderPrices.session),
  check: money(ladderPrices.check),
  slice: money(ladderPrices.slice),
  closeMin: money(ladderPrices.closeMin),
  closeMax: money(ladderPrices.closeMax),
  supportMin: money(ladderPrices.standingMin),
};

const studio = brand.legalName;
const city = brand.address.street;
const country = brand.address.countryName;

const fromQuestions = (items: readonly { q: string; a: string }[]): SeoFaq[] =>
  items.map((item) => ({ question: item.q, answer: item.a }));

const industryShorts = publishedIndustries.map((i) => i.short.toLowerCase());
const leadTechnologies = publishedTechnologies.slice(0, 4).map((t) => t.name);

/* ── Fixed pages ────────────────────────────────────────────────────────── */

export const seoCopy: Record<StaticPublicRoute, SeoCopy> = {
  "/": {
    title: "Breakthrough Pulse: AI, web and mobile",
    description: `AI product engineering from ${studio}: LLM features, web applications and mobile apps for startups and product teams. Fixed scope, published prices.`,
    h1: "Product engineering for AI, web and mobile, at a published price",
    intro: `${studio} is an independent engineering studio in ${city} that builds new products, finishes ones that will not ship and puts AI features into real workflows.`,
    faq: [
      {
        question: `What does ${studio} do?`,
        answer:
          "We are an engineering studio. We build web applications, mobile apps and AI features, review codebases that will not ship, and support products after launch. We do not do brand or product design, and we say so when a project needs a designer.",
      },
      {
        question: "How much does a software project cost?",
        answer: `Every price is published. ${read.name} is free. ${session.name} is ${price.session}, ${check.name} is ${price.check} and ${slice.name} is ${price.slice}. A full project is a fixed scope between ${price.closeMin} and ${price.closeMax}, agreed in writing before any code.`,
      },
      {
        question: "Where is the studio, and can it work with a company abroad?",
        answer: `The studio is in ${city}, ${country}, and works remotely. Prices are in US dollars and are the same for everyone. For a company in the EU, the contract adds Standard Contractual Clauses for data transfers.`,
      },
      {
        question: "Are the projects on this site work you did for those companies?",
        answer:
          "Most entries in the work library are engineering studies. A study explains how a kind of product is built. It does not say the studio built that product for that company. The studio's own projects are labelled as such.",
      },
    ],
  },

  "/work": {
    title: "Software engineering studies and studio projects",
    description: `${stats.projects} project pages on AI search, healthcare data, marketplaces, identity checks and mobile apps. Filter by technology, industry, platform and capability.`,
    h1: "Engineering studies and studio projects",
    intro: `A library of ${stats.projects} project pages: ${stats.studies} engineering studies and ${stats.studioProjects} projects of the studio's own, each with the challenge, the approach and the technology.`,
    faq: [
      {
        question: "What is an engineering study?",
        answer:
          "A written account of how a particular kind of product is engineered: the challenge, the approach, the stack and what is handed over. It describes a pattern. It is not a statement that the studio built the product for the company named.",
      },
      {
        question: "How do I find work that is close to my project?",
        answer:
          "Filter the library by technology, industry, platform or capability. Each project page links to the related services, the industry page and the specialists whose discipline matches.",
      },
      {
        question: "How do I know who worked on a project?",
        answer:
          "A person is credited on a project only when the project entry carries a written contribution for them. Everyone else shown beside a project is there because their discipline is relevant, and the page says which is which.",
      },
    ],
  },

  "/missions": {
    title: "Software engineering services by product need",
    description: `${stats.capabilities} engineering disciplines, from applied AI and SaaS platforms to mobile, cloud and security. Choose what you need and see who does it and what it costs.`,
    h1: "Engineering services, organised by what you need",
    intro:
      "Start from the problem you have, see the discipline that answers it, the specialists whose discipline matches and the published price it starts at.",
    faq: [
      {
        question: "Which service do I need?",
        answer: `Start from the problem, not the technology. Pick the need closest to yours and the page shows the discipline, related studies and the engagement it starts with. If you are not sure, ${read.name} is free and tells you in writing where we would begin.`,
      },
      {
        question: "What do the services cost?",
        answer: `Each service starts on a published engagement: ${session.name} at ${price.session}, ${check.name} at ${price.check} or ${slice.name} at ${price.slice}. A full project is a fixed scope between ${price.closeMin} and ${price.closeMax}.`,
      },
      {
        question: "Can you take over code that another team wrote?",
        answer: `Yes, and it starts with ${check.name}: ${lowerFirst(check.body)} We do not quote a repair for a codebase we have not read.`,
      },
    ],
  },

  "/vibe-code-cleanup": {
    title: "Vibe Code Cleanup & AI Software Rescue",
    description: "Send a screenshot or the last steps before a failure. We reproduce the bug, fix the code and add a test. The first review is free.",
    h1: "Show us the bug. An engineer finds the cause.",
    intro: "Send the page, the error, or the last thing you did. We reproduce it, fix the code, and leave a test so it stays fixed.",
  },
  "/services": {
    title: "Software development services, priced in the open",
    description: `AI applications and automation, custom web and mobile apps, SaaS platforms, first releases and code audits. Fixed scope, published prices, one written scope.`,
    h1: "Software development services",
    intro: `What the studio builds, in the words a buyer uses. Each line links to the discipline that carries it, the studies that share the pattern and the published price it starts at.`,
    faq: [
      {
        question: "What software development services does bpulse offer?",
        answer: `AI application development and AI workflow automation, custom web applications, mobile apps, SaaS platforms, MVP and first-release development, and software rescue, audits and modernization. ${stats.capabilities} engineering disciplines sit behind them.`,
      },
      {
        question: "How much do the services cost?",
        answer: `Every engagement starts on a published price: ${read.name} is free, ${session.name} is ${price.session}, ${check.name} is ${price.check} and ${slice.name} is ${price.slice}. A full project is a fixed scope between ${price.closeMin} and ${price.closeMax}.`,
      },
      {
        question: "Do you build AI features into an existing product?",
        answer:
          "Yes. The work is the model's job, the retrieval over your data, an evaluation set of real inputs, and a fallback for the cases it gets wrong. It starts with a session or a first slice, not a rebuild.",
      },
      {
        question: "Can you take over an unfinished project?",
        answer: `Yes, and it starts with ${check.name}: a read of the repository and a written verdict of keep, repair or rebuild, with what each would take. We do not quote a repair for code we have not read.`,
      },
    ],
  },

  "/pricing": {
    title: "Software development pricing, published in full",
    description: `Every price is on the page: a free written review, a ${price.session} consultation, a ${price.check} code audit, a ${price.slice} first release and fixed-scope projects from ${price.closeMin}.`,
    h1: "Published prices for software development",
    intro:
      "Six ways to work with the studio, each with a price anyone can read before talking to anyone, in US dollars and the same for every client.",
    faq: fromQuestions(pricingQuestions.slice(0, 4)),
  },

  "/read": {
    title: "Free written review of your software project",
    description:
      "Describe what is stuck and get a written reply in one business day: what we think is happening and what we would look at first. Free, with no sales call.",
    h1: "A free written review of your project",
    intro:
      "Answer five short questions about what is stuck and the studio writes back within one business day.",
    faq: [
      {
        question: `What do I get from ${read.name}?`,
        answer: `${read.body}`,
      },
      {
        question: "Is it really free?",
        answer: `Yes. ${read.name} costs nothing and ${lowerFirst(read.credit)} The first paid step is ${session.name} at ${price.session}, and only if you want it.`,
      },
      {
        question: "How long does it take?",
        answer:
          "Five short questions on your side, and a written reply from us in one business day.",
      },
    ],
  },

  "/session": {
    title: "Technical consultation with a senior engineer",
    description: `Ninety minutes with a senior engineer on your actual problem for ${price.session}. You leave with a written scope and a price range, credited if you buy within 30 days.`,
    h1: "A ninety-minute technical consultation, with a written scope",
    intro: `${session.body}`,
    faq: [
      {
        question: `What happens in ${session.name}?`,
        answer: `${session.body} It is a working conversation about your product, not a sales call.`,
      },
      {
        question: `Is the ${price.session} fee credited?`,
        answer: `Yes. ${session.credit}`,
      },
      {
        question: `When is ${session.name} the right place to start?`,
        answer: `When you have an idea and no code yet, or a decision to make before anyone builds. If code already exists and will not ship, ${check.name} is the better start.`,
      },
    ],
  },

  "/check": {
    title: "Code audit: keep, repair or rebuild in five days",
    description: `A five-day code audit of your repository for ${price.check}. A written verdict of keep, repair or rebuild, with what each would take. Credited against a build.`,
    h1: "A five-day code audit with a written verdict",
    intro: `${check.body}`,
    faq: [
      {
        question: `What do I receive at the end of ${check.name}?`,
        answer:
          "A written verdict on your codebase: keep it, repair it or rebuild it, with what each option would take. Sample reports are on the page and can be read in full before you buy.",
      },
      {
        question: "What happens to the fee if I go on to build with you?",
        answer: `${check.credit} If the verdict is keep and you do not build, the fee is returned.`,
      },
      {
        question: "Can you audit code written by another team?",
        answer:
          "Yes. That is what it is for. We spend five days inside the repository before saying anything about what a repair or a rebuild would take.",
      },
    ],
  },

  "/first-slice": {
    title: "MVP first release: fixed price, two weeks",
    description: `MVP development at a fixed price: one working feature in production in two weeks for ${price.slice}. A first release to put in front of users or investors.`,
    h1: "A first working release in two weeks, at a fixed price",
    intro: `${slice.body}`,
    faq: [
      {
        question: `What is ${slice.name}?`,
        answer: `${slice.body} It costs ${price.slice}.`,
      },
      {
        question: "Is it a full MVP?",
        answer:
          "No. It is the first working part of one: a single thing that runs in production, so the next decision is made on something real. It is a beginning, not a finish.",
      },
      {
        question: "What happens after the two weeks?",
        answer: `You own what was built. If you want the rest, it becomes a full project: ${lowerFirst(close.body.replace(/^The full project\.\s*/, ""))} The published band is ${closeRange}.`,
      },
    ],
  },

  "/second-chair": {
    title: "Ongoing engineering support after launch",
    description: `A named engineer on your repository after launch, from ${price.supportMin} a month. Recorded sessions and written audits pass the knowledge to your team. Cancel any month.`,
    h1: "Engineering support after launch, until your team has it",
    intro: `Monthly support from a named engineer who works in your repository and teaches your team to run it, priced at ${support.price}.`,
    faq: fromQuestions(secondChairQuestions.slice(0, 4)),
  },

  "/how-it-works": {
    title: "How a fixed-scope software project runs",
    description:
      "The whole process from first message to handover: written review, scoping session, code audit, scope lock, build, handover training and support after launch.",
    h1: "How a project runs, from first message to handover",
    intro:
      "Every step of a fixed-scope project in order, with what you receive at each one and what is agreed in writing before any code.",
  },

  "/team": {
    title: "Engineers for AI, full stack, cloud and DevOps",
    description: `Hire engineers for your product by fixed scope, not by the hour. ${stats.people} specialist profiles across AI, full-stack, cloud, reliability and security.`,
    h1: "The people behind the studio",
    intro: `Browse ${stats.people} specialist profiles by expertise, with each person's toolkit, related engineering studies and a way to send a brief.`,
  },

  "/about": {
    title: `Independent engineering studio in ${city}, ${country}`,
    description: `${studio} is an independent engineering studio in ${city}, ${country}, building AI, web and mobile products. Who runs it and how it works.`,
    h1: `An independent engineering studio in ${city}`,
    intro: `${studio} builds AI, web and mobile products from ${city}, under a published standard and published prices.`,
  },

  "/start": {
    title: "Start a project: build your brief in six questions",
    description:
      "Answer six questions and get a project brief you can edit, download and send. Compare the published prices first. Nothing is sent until you choose to send it.",
    h1: "Start a project with a six-question brief",
    intro:
      "Six questions turn what you have in mind into a brief you can review, download and send to the studio when you are ready.",
    faq: [
      {
        question: "What happens after I send the brief?",
        answer:
          "The studio reads it and replies within one business day. Nothing is charged for sending a brief.",
      },
      {
        question: "Do I have to book a call?",
        answer: `No. The brief and ${read.name} are both written. A call happens only if you ask for one.`,
      },
      {
        question: "Is my brief sent automatically?",
        answer:
          "No. You can edit the brief and download a copy. It reaches the studio only when you agree and press send.",
      },
    ],
  },

  "/contact": {
    title: "Contact the studio about your project",
    description: `Tell us what you are building or what is stuck. The studio reads every message within one business day. Based in ${city}, working remotely.`,
    h1: "Tell us what you are building",
    intro:
      "Write a few lines about your product and what you need, and the studio reads it within one business day.",
  },

  "/products": {
    title: "Relay, Kept, Clipdesk and Perkly",
    description:
      "The Breakthrough Pulse product portfolio: Relay, Kept, Clipdesk and Perkly, each with its release state, public destination and real screenshots.",
    h1: "The tools the company builds for itself",
    intro:
      "Four products built by Breakthrough Pulse, shown with verified destinations and real screenshots.",
  },

  "/standard": {
    title: "How engineers are vetted: five gates and a review",
    description:
      "How the studio decides who works with clients: five gates before anyone is client-facing, then a quarterly review. The whole standard is published here.",
    h1: "The standard every client-facing engineer passes",
    intro:
      "Five gates decide who works with clients, and a quarterly review decides who keeps doing so.",
  },

  "/careers": {
    title: `Engineering careers at a ${city} product studio`,
    description: `Explore engineering roles at ${studio} in ${city}. See the pay, the products we build and how our hiring process works. There’s no fee to apply.`,
    h1: "Careers at bpulse.",
    intro:
      "We’re a product engineering studio in Lahore. You’ll shape the brief, write the code and stay with it through launch.",
  },

  "/notices": {
    title: "Hard questions about the studio, answered plainly",
    description:
      "The uncomfortable questions a buyer asks an engineering studio overseas, each answered in public, including what the studio is bad at and when not to hire it.",
    h1: "Questions we get asked, answered plainly",
    intro:
      "Every awkward question in one place, including the ones about what the studio does badly.",
  },

  "/security": {
    title: "How the studio handles your code and data",
    description: `How ${studio} handles client code, credentials and data: where information lives, who can reach it and how to report a security problem.`,
    h1: "How your code and data are handled",
    intro:
      "Where client information lives, who has access to it and how to report a problem.",
  },

  "/legal": {
    title: "Agreements, privacy and data handling",
    description: `Where to ask about contracts, privacy and data handling at ${studio}. Published documents are listed here, with a contact for anything else.`,
    h1: "Agreements and privacy",
    intro:
      "The published documents, and who to write to about a contract or a privacy question.",
  },

  "/legal/data": {
    title: "Where client data is stored and transferred",
    description: `Where data lives, what leaves ${country}, and why EU and UK companies need Standard Contractual Clauses to work with a studio in ${city}. Stated plainly.`,
    h1: "Where data goes",
    intro: `What is stored where, what crosses a border and what paperwork that requires for a company outside ${country}.`,
  },

  "/lab": {
    title: "Try the project review tool in your browser",
    description: `Run the tool behind ${read.name} in your browser on sample input and see how a project description is read. No client data is used and nothing is sent.`,
    h1: "See how a project description is read",
    intro:
      "The same tool the free review uses, running in your browser on made-up input.",
  },

  "/demo": {
    title: "Sample client workspace with example data",
    description:
      "Open a sample of the workspace a client sees during a fixed-scope project: scope, progress, findings, documents and handover. Everything shown is sample data.",
    h1: "The client workspace, with sample data",
    intro:
      "A walk through what a client can open during a project, filled with sample data.",
  },

  "/match": {
    title: "Find engineers matched to your problem",
    description:
      "Describe the engineering problem you are facing and see which specialist profiles are relevant and why. A quick way to find the right person to write to.",
    h1: "Describe what is stuck",
    intro:
      "Write the problem in your own words and see the profiles whose experience fits it.",
  },

  "/direct": {
    title: "Send a brief to a specific specialist",
    description:
      "Choose a specialist by expertise and write a brief about their field. The studio reviews every brief and does not promise a particular person is available.",
    h1: "Who is your brief for?",
    intro:
      "Pick the field your project needs and write a brief for the studio to review.",
  },

  "/industries": {
    title: fitTitle(
      `Industries: ${list(industryShorts.slice(0, 3))} and more`,
      "Software engineering by industry",
    ),
    description: compose(
      `Engineering problems and the patterns that answer them in ${stats.industries} fields, including ${list(industryShorts.slice(0, 4))}.`,
      "Each one is backed by project pages.",
    ),
    h1: "Software engineering by industry",
    intro: `The engineering problems that come up in ${list(industryShorts)}, and the project pages that describe an answer to each.`,
  },

  "/technologies": {
    title: fitTitle(
      `Technology stack: ${list(leadTechnologies)}`,
      `Technology stack: ${list(leadTechnologies.slice(0, 3))}`,
      "The technology stack behind the work",
    ),
    description: compose(
      `The ${stats.technologies} technologies named most across the project library and the team, including ${list(leadTechnologies)}.`,
      "Each has its projects and specialists.",
    ),
    h1: "The technology behind the work",
    intro: `${stats.technologies} technologies with a page each, showing the projects that use it and the specialists who list it in their own stack.`,
  },

  "/guides": {
    title: "Engineering guides, tools and checklists",
    description:
      "Compare software quotes, plan an MVP, check a codebase or test an AI feature with worked examples, practical tools and downloadable checklists.",
    h1: "Engineering guides",
    intro:
      "How much should an MVP cost? Is that codebase worth saving? Work through the numbers and take a checklist to your next meeting.",
  },

  "/tools/mvp-cost": {
    title: "MVP cost calculator: estimate your first release",
    description:
      "Estimate what an MVP costs using the studio's published prices. Answer four questions about scope and see the engagement your build starts with.",
    h1: "MVP cost calculator",
    intro:
      "Four questions about scope, the published prices, and the engagement a first release starts with.",
    faq: [
      {
        question: "What does the calculator estimate?",
        answer:
          "It maps your answers to one of the published engagements and shows its published price, or a position inside the published full-project band. It does not quote a project: the number for a matter is written before any code.",
      },
      {
        question: "Is the estimate free?",
        answer:
          "Yes. The calculator runs in your browser and sends nothing. The written review it links to is also free, and nothing on it asks for a meeting.",
      },
      {
        question: "Why is the full-build range wide?",
        answer:
          "Because scope, integrations and deadlines move the price. The studio publishes a band rather than a single number, so the range is honest about what it does not yet know.",
      },
    ],
  },

  "/tools/build-vs-buy": {
    title: "Build versus buy: hiring, a studio or a product",
    description:
      "Compare the three ways to get the same software scope: hire a team, commission a studio or buy a product. Enter your own numbers; see cost per unit of scope.",
    h1: "Build versus buy, with your own numbers",
    intro:
      "Three ways to get the same scope. Enter your own costs and compare them per unit of scope, not by sticker price.",
    faq: [
      {
        question: "Should I build in-house or hire a studio?",
        answer:
          "It depends on how long you need the capability and how fast you need it. Hiring costs less in cash below the point where the running cost passes a fixed price, and more above it. The calculator shows that month from your own numbers.",
      },
      {
        question: "Is buying a product cheaper than building?",
        answer:
          "Only if it covers most of the scope. A product that covers 60% of what you need costs 1.67 times its license to cover the same ground, because the rest still has to be built or worked around.",
      },
      {
        question: "What does the calculator leave out?",
        answer:
          "Recruiting fees, benefits, equipment, attrition, maintenance beyond the period, and the value of the scope you do not get. It compares cash cost and time, not suitability.",
      },
      {
        question: "Are the default numbers real benchmarks?",
        answer:
          "No. They are examples so the model runs immediately. Every field is editable and the assumptions are listed beside the result.",
      },
    ],
  },
};

/* ── Projects ───────────────────────────────────────────────────────────── */

const industryOf = (project: ProjectEntry) =>
  publishedIndustries.find((i) => i.projects.some((p) => p.id === project.id));

export function projectSeo(project: ProjectEntry): SeoCopy {
  const own = project.kind === "studio";
  const field = industryOf(project)?.short.toLowerCase();
  // "Compliance workspace: compliance engineering study" says it twice.
  const named = field && !project.name.toLowerCase().includes(field) ? field : undefined;
  const stack = project.technologies.slice(0, 3);
  return {
    title: own
      ? fitTitle(
          `${project.name}: a ${studio} studio project`,
          `${project.name}: studio project`,
          project.name,
        )
      : fitTitle(
          named
            ? `${project.name}: ${named} engineering study`
            : `${project.name}: engineering study`,
          `${project.name}: engineering study`,
          project.name,
        ),
    description: compose(
      project.scope,
      own
        ? `A project of the studio's own, ${project.status === "prototype" ? "at prototype stage" : "in development"}.`
        : !/engineering study/i.test(project.scope) &&
            "An engineering study of the pattern, not a client engagement.",
      stack.length >= 2 && `Technologies: ${list(stack)}.`,
      [
        "Read the challenge, the approach and the related services.",
        "Read the challenge and the approach.",
        "Read the approach.",
      ],
    ),
    h1: project.name,
    intro: project.scope,
  };
}

/* ── Capabilities (/missions/[id]) ──────────────────────────────────────── */

const capabilityTitles: Record<string, string> = {
  // Applied AI lists retrieval, evaluation and model fallback as its practice.
  ai: "AI integration: LLM and RAG features in production",
  agents: "AI agent development with human approval",
  saas: "Multi-tenant SaaS platform development",
  web: "Web application development: React and Next.js",
  mobile: "Mobile app development for iOS and Android",
  cloud: "Cloud infrastructure and migration consulting",
  devops: "DevOps consulting: CI/CD and release reliability",
  security: "Application security review: sign-in and access",
  seo: "Technical SEO for web applications and CMS sites",
  integrations: "API development and third-party integrations",
  architecture: "Software architecture consulting and discovery",
};

export function capabilitySeo(capability: Capability): SeoCopy {
  const start = rung(capability.ladderId);
  const title = fitTitle(
    capabilityTitles[capability.id] ?? `${capability.need} engineering services`,
    capability.need,
  );
  return {
    title,
    description: compose(
      capability.involves,
      `Starts with ${start.name}, ${start.price}.`,
      ["Fixed scope, agreed in writing.", "Published prices."],
    ),
    h1: title,
    intro: capability.involves,
    faq: [
      {
        question: `What is handed over at the end of ${capability.need} work?`,
        answer: capability.handover,
      },
      {
        question: "How does it start, and what does it cost?",
        answer: `It starts with ${start.name}: ${start.price}, ${start.meter.toLowerCase()}. ${start.body}`,
      },
      {
        question: "What is the first thing you will ask?",
        answer: `${capability.question} The answer shapes the scope, and the scope is agreed in writing before any code.`,
      },
    ],
  };
}

/* ── The six original engagement routes (/missions/[slug]) ──────────────── */

const missionTitles: Record<string, string> = {
  "ship-the-last-twenty": "Finish a stalled software project and ship it",
  "hold-production": "Production stabilisation for recurring incidents",
  "model-in-the-product": "Move a machine learning model into production",
  "prove-the-model": "LLM evaluation: test whether the model is right",
  "compliance-grade": "Documented access control and audit foundations",
  "keep-the-capability": "Knowledge transfer for a one-person codebase",
};

export function missionSeo(mission: Mission): SeoCopy {
  const start = rung(mission.ladderId);
  const [first] = sentences(mission.dek);
  const title = fitTitle(missionTitles[mission.slug] ?? mission.name, mission.name);
  return {
    title,
    description: compose(
      mission.problem,
      first,
      `Priced on ${start.name}: ${start.price}.`,
      [
        "The scope is agreed in writing before any code.",
        "Scope agreed in writing first.",
        "Fixed scope in writing.",
      ],
    ),
    h1: mission.name,
    intro: mission.problem,
  };
}

/* ── Industries ─────────────────────────────────────────────────────────── */

const industryTitles: Record<string, string> = {
  fintech: "Fintech and lending software development",
  healthcare: "Healthcare software development and EHR data",
  commerce: "Marketplace and ecommerce platform development",
  compliance: "Identity verification and compliance software",
  publishing: "Publishing platforms and content systems",
  software: "Developer tools, internal tools and infrastructure",
};

export function industrySeo(industry: Industry): SeoCopy {
  const copy = industryCopy[industry.id];
  const title = fitTitle(
    industryTitles[industry.id] ?? `${industry.name} software engineering`,
    industry.name,
  );
  const needs = industry.capabilities.slice(0, 3).map((c) => lowerFirst(c.need));
  const stack = industry.technologies.slice(0, 3);
  return {
    title,
    description: compose(
      `Engineering patterns in ${industry.name.toLowerCase()}, drawn from ${industry.projects.length} project pages.`,
      needs.length > 0 && `Covers ${list(needs)}.`,
      stack.length > 0 && `Technologies: ${list(stack)}.`,
      "See the problems and the approach.",
    ),
    h1: title,
    intro:
      copy?.lede ??
      `The engineering problems that come up in ${industry.name.toLowerCase()} products and the patterns that answer them.`,
    faq: copy?.faq,
  };
}

/* ── Technologies ───────────────────────────────────────────────────────── */

const technologyTitles: Record<string, string> = {
  llms: "LLM engineering: model choice, evaluation, fallback",
  rag: "RAG development: retrieval-augmented generation",
  aws: "AWS engineering: serverless and cloud backends",
  docker: "Docker engineers and container workflows",
  kubernetes: "Kubernetes engineers and cluster operations",
};

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * True while a specialist's own focus list names local language models. The
 * LLM page mentions them only then, so the phrase never outlives the record.
 */
export const localModels = specialists.some((person) =>
  person.focus.some((item) => /local language models/i.test(item)),
);

export function technologySeo(technology: Technology): SeoCopy {
  const copy = technologyCopy[technology.id];
  const title = fitTitle(
    technologyTitles[technology.id] ??
      `${technology.name} development: projects and engineers`,
    `${technology.name} development`,
    technology.name,
  );
  const projectCount = technology.projects.length;
  const peopleCount = technology.people.length;
  const evidence =
    projectCount > 0
      ? `${technology.name} appears on ${count(projectCount, "project page", "project pages")}${
          peopleCount > 0
            ? ` and in the stack of ${count(peopleCount, "specialist", "specialists")}`
            : ""
        }.`
      : `${count(peopleCount, "specialist lists", "specialists list")} ${technology.name} in their own stack.`;
  const beside = technology.usedWith.slice(0, 3);
  const needs = technology.capabilities.slice(0, 2).map((c) => lowerFirst(c.need));
  return {
    title,
    description: compose(
      evidence,
      technology.id === "llms" &&
        localModels &&
        "Covers hosted models and local language models.",
      beside.length > 0 && `Most often used with ${list(beside)}.`,
      needs.length > 0 && `Related services: ${list(needs)}.`,
      projectCount === 0 &&
        `No project page names ${technology.name} yet, so the patterns here are general ones.`,
      [
        "See the patterns, the people and how to start a project.",
        "See the people and how to start.",
        "See who to ask.",
      ],
    ),
    h1: title,
    intro: copy?.lede ?? evidence,
    faq: copy?.faq,
  };
}

/* ── People ─────────────────────────────────────────────────────────────── */

type PublicPerson = Pick<Specialist, "id" | "name" | "role">;

const roleInWords = (role: string) => role.replace(/\s·\s/g, " and ").replace(/\s&\s/g, " and ");

/** Uses the public name and role only. Nothing else about the person. */
export function personSeo(person: PublicPerson): SeoCopy {
  const role = roleInWords(person.role);
  return {
    title: fitTitle(
      `${person.name}: ${role}`,
      `${person.name}: ${person.role.split(/\s[·&]\s/)[0]}`,
      person.name,
    ),
    description: compose(
      `${person.name}, ${role}, in the ${studio} specialist directory.`,
      [
        "See skills, related engineering studies and how to send a brief.",
        "See skills, related studies and how to get in touch.",
        "Profile and contact.",
      ],
    ),
    h1: person.name,
    intro: `${person.name}, ${role}.`,
  };
}

/** The enquiry page for one person (/direct/[id]). */
export function directSeo(person: PublicPerson): SeoCopy {
  const role = roleInWords(person.role);
  return {
    title: fitTitle(
      `Send a project brief to ${person.name}`,
      `Brief for ${person.name}`,
    ),
    description: compose(
      `Write a project brief in the field ${person.name} covers: ${role}.`,
      "The studio reviews every brief.",
      ["It does not promise that a particular person is available.", "Published prices apply."],
    ),
    h1: `A brief for ${person.name}`,
    intro: `Describe a project in ${person.name}'s field and the studio reviews it.`,
  };
}

/* ── Published documents (/legal/[slug]) ────────────────────────────────── */

export function documentSeo(document: { name: string }): SeoCopy {
  return {
    title: fitTitle(document.name, "Published document"),
    description: compose(
      `${document.name}: a published ${studio} document.`,
      "Read the current version in full, with the date it was issued and who to contact about it.",
    ),
    h1: document.name,
    intro: `The current published version of ${document.name}.`,
  };
}

/* ── Guides (/guides/[slug]) ────────────────────────────────────────────── */

export function guideSeo(guide: Guide): SeoCopy {
  return {
    title: guide.title,
    description: guide.description,
    h1: guide.h1,
    intro: guide.intro,
    faq: guide.faq,
  };
}

export function productSeo(slug: string): SeoCopy | null {
  const product = productBySlug(slug);
  if (!product) return null;
  const titles: Record<string, string> = {
    relay: "Relay: leads, inbox and the next move",
    kept: "Kept: delivery work without chasing",
    clipdesk: "Clipdesk: scripts from research on a Mac",
    perkly: "Perkly: attention, growth and choice",
  };
  const descriptions: Record<string, string> = {
    relay:
      "Relay is the Breakthrough Pulse workspace for leads, inbox and follow-up. Live at relay.bpulse.dev with a free plan and no card required.",
    kept:
      "Kept is the Breakthrough Pulse workspace for project context, weekly work and client commitments. Public in early access at kept.bpulse.dev.",
    clipdesk:
      "Clipdesk is open-source creator intelligence from Breakthrough Pulse. Public beta for macOS, with models running on the creator's own machine.",
    perkly:
      "Perkly is a Breakthrough Pulse companion for clearer prompts and practical learning. Early access at perkly.bpulse.dev. Rewards are not payable yet.",
  };
  return {
    title: titles[slug] ?? product.name,
    description: descriptions[slug] ?? product.description,
    h1: product.name,
    intro: product.description,
  };
}

/* ── Lookup ─────────────────────────────────────────────────────────────── */

const clean = (path: string) => path.split(/[?#]/)[0].replace(/\/+$/, "") || "/";

/** The search copy for any public path, or null when the path is not public. */
export function seoFor(path: string): SeoCopy | null {
  const route = clean(path);
  if (route in seoCopy) return seoCopy[route as StaticPublicRoute];

  const [, section, id, extra] = route.split("/");
  if (!id || extra) return null;

  if (section === "work") {
    const project = projects.find((p) => p.id === id);
    return project ? projectSeo(project) : null;
  }
  if (section === "products") {
    return productSeo(id);
  }
  if (section === "missions") {
    const capability = capabilities.find((c) => c.href === route);
    if (capability) return capabilitySeo(capability);
    const mission = missions.find((m) => m.slug === id);
    return mission ? missionSeo(mission) : null;
  }
  if (section === "industries") {
    const industry = publishedIndustries.find((i) => i.id === id);
    return industry ? industrySeo(industry) : null;
  }
  if (section === "technologies") {
    const technology = publishedTechnologies.find((t) => t.id === id);
    return technology ? technologySeo(technology) : null;
  }
  if (section === "guides") {
    const guide = guides.find((g) => g.slug === id);
    return guide ? guideSeo(guide) : null;
  }
  if (section === "team" || section === "direct") {
    const person = specialists.find((p) => p.id === id);
    if (!person) return null;
    return section === "team" ? personSeo(person) : directSeo(person);
  }
  if (section === "legal") {
    const document = publicDocuments.find((d) => d.slug === id);
    return document ? documentSeo(document) : null;
  }
  return null;
}

/**
 * Next metadata for a public path, ready to export from a page:
 *
 *   export const metadata = metadataFor("/pricing");
 *
 * Pass `image` to keep a page's own social image.
 */
export function metadataFor(
  path: string,
  options: { image?: string; type?: "website" | "article" | "profile" } = {},
): Metadata {
  const copy = seoFor(path);
  if (!copy) throw new Error(`No search copy for ${path}`);
  return buildMetadata({
    title: copy.title,
    description: copy.description,
    path: clean(path),
    ...options,
  });
}
