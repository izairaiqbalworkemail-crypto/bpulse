import { studioGuides } from "./studio-guides";
import { closeRange, ladderPrices, money } from "./ladder";

/**
 * The guides hub. Long-form notes that answer one search intent each and link
 * to the one service they support.
 *
 * Every name, price and count comes from the content modules. A guide never
 * claims a client result, a percentage, an award or a review. Where it uses the
 * studio's own work, it says it is a study.
 *
 * The SEO strings (title, description, h1, intro, faq) are guarded by
 * `src/content/seo-copy.test.ts`: no banned claims, no internal voice words.
 */

export type GuideSection = {
  heading: string;
  paragraphs: string[];
  list?: string[];
};

export type Guide = {
  slug: string;
  /** Without the brand suffix. */
  title: string;
  description: string;
  h1: string;
  intro: string;
  /** Null credits Breakthrough Pulse as an organization. */
  authorId: string | null;
  published: string;
  updated: string;
  sections: GuideSection[];
  takeaways: string[];
  related: { label: string; href: string };
  /** A downloadable asset that belongs with the guide. */
  resource?: { label: string; href: string; note: string };
  faq: { question: string; answer: string }[];
};

export const guides: Guide[] = [
  {
    slug: "keep-repair-rebuild",
    title: "Keep, repair or rebuild a stalled codebase",
    description:
      "Follow a stalled change from the original request to a running release. Use a decision table to weigh a small repair against replacing part of the system.",
    h1: "Keep, repair or rebuild",
    intro:
      "The original developer has left and the next release keeps slipping. Before you pay for a rewrite, ask someone new to run the code and change one small thing.",
    authorId: "aneeb",
    published: "2026-12-24",
    updated: "2026-12-31",
    takeaways: [
      "Separate a missing decision from a missing skill or a defect you can reproduce.",
      "Test a small repair before pricing a replacement. Include the cost of moving live data.",
      "Read the repository before anyone quotes you a number.",
    ],
    related: { label: "The Check: a five-day code audit", href: "/check" },
    sections: [
      {
        heading: "Where did the last change stop?",
        paragraphs: [
          "Pick the last change that should have reached a user. A revised invoice layout is ideal. It is small enough that people can remember what happened and ordinary enough that it should exercise the usual release path.",
          "Ask the person who requested it to show the original request. Ask an engineer to find the matching change and the last successful test. Ask support which version a user can see today. If the change is waiting for a decision about tax labels, a new framework will buy you the same wait.",
          "Now try a clean checkout using the written instructions and test data. Record the first point where the second engineer needs the original author. An undocumented setup step and a broken invoice calculation call for different kinds of help.",
        ],
      },
      {
        heading: "The three verdicts",
        paragraphs: [
          "A code audit ends in one of three verdicts. They are not a ranking from worst to best; they are three different diagnoses.",
        ],
        list: [
          "Keep: the codebase is sound. The reason it is not shipping is process, not code. The fix is a release pipeline, a decision log or a smaller scope.",
          "Repair: the codebase has real defects in a few places. The fix is targeted work on those places, with tests, not a fresh start.",
          "Rebuild: the foundations are wrong in a way that makes repair more expensive than starting again. This is rare, and it is the verdict that should make everyone most careful.",
        ],
      },
      {
        heading: "What a rewrite actually costs",
        paragraphs: [
          "A rewrite is not just the new code. It is the new code plus the behaviour the old system had that nobody wrote down, plus the parallel running, plus the migration, plus the period where both systems exist. That is why a rebuild is the most expensive option even when the old code looks bad.",
          `The published band for a full project is ${closeRange}, fixed scope. A rebuild sits at the top of that band, because it carries all of the above. A repair usually sits below it. Knowing which one you are buying is the whole point of reading the repository first.`,
        ],
      },
      {
        heading: "How to decide without a developer in house",
        paragraphs: [
          "You do not need to read the code yourself. You need someone to read it and show you the evidence. Ask for three things: a list of what works, a list of what is broken and why, and a separate list of what the audit could not determine. A verdict without a third list is a guess.",
          "Then ask what each option costs as a range, not a number. A fixed number for a codebase nobody has read is a number that will move.",
        ],
      },
      {
        heading: "When a rebuild is the right answer",
        paragraphs: [
          "A rebuild is right when the foundations are wrong in a way that touches everything: the data model, the access model, or the release process. It is wrong when the foundations are fine and the problem is that the team is afraid to change them.",
          "The honest test is this: if the same features had to be rebuilt next year on the same foundations, would you rebuild again? If yes, rebuild. If no, repair.",
        ],
      },
    ],
    faq: [
      {
        question: "How long does a code audit take?",
        answer:
          "The Check takes five business days inside the repository and ends with a written verdict of keep, repair or rebuild, with what each option would take.",
      },
      {
        question: "Should I rewrite my application?",
        answer:
          "Usually not until you know why it is stalled. A rewrite fixes code problems and makes scope problems worse. Read the repository before you decide.",
      },
      {
        question: "Can you audit code another team wrote?",
        answer:
          "Yes. That is what it is for. The audit reads the repository and reports what it finds, including what it could not determine.",
      },
    ],
  },

  {
    slug: "mvp-cost",
    title: "How much an MVP costs, and what moves the number",
    description:
      "MVP cost is set by scope, integrations and deadlines, not by the word MVP. A plain breakdown of what moves the number and what does not.",
    h1: "How much an MVP costs",
    intro:
      "Say you want to sell workshop places online. Do you need a marketplace, or would a booking link and a confirmation email answer the first question?",
    authorId: "aneeb",
    published: "2026-12-24",
    updated: "2026-12-31",
    takeaways: [
      "Scope, integrations and deadlines move the price. The word MVP does not.",
      "The cheapest honest MVP is one feature that works, not ten that half work.",
      "A published price is only meaningful next to a published scope.",
    ],
    related: { label: "Estimate your MVP", href: "/tools/mvp-cost" },
    sections: [
      {
        heading: "The word MVP is not a scope",
        paragraphs: [
          "Two people can quote the same word for different products. One means a single workflow with a login. The other means a marketplace with two sides, payments and an admin. The first is a few thousand dollars of work. The second is a product.",
          'This is why published "MVP from" prices are hard to compare. The floor is real, but it is the floor of one specific scope. Ask what the floor includes before you compare numbers.',
        ],
      },
      {
        heading: "What actually moves the number",
        paragraphs: ["Five things move an MVP budget more than anything else."],
        list: [
          "The number of core features. Every feature shows up in design, frontend, backend and testing at once.",
          "Integrations. Payments, accounts, a third-party API and an AI feature each add real work, and the money and compliance ones add more.",
          "The deadline. Compressing the same work costs more, because the same hours are bought sooner.",
          "Platforms. Web only is cheaper than native iOS and Android.",
          "Design. A bespoke design system costs more than a proven component library.",
        ],
      },
      {
        heading: "Write one acceptance test",
        paragraphs: [
          "For the workshop example, write down what has to happen when two people try to take the last place. One gets the seat. The other sees that it has gone. The organiser can see who booked and can reach them if the workshop moves.",
          "That sentence pays for itself. A designer can point to the sold-out state, an engineer can test simultaneous requests and the organiser can decide whether a waiting list matters on day one. A request for a booking page would have left all three decisions open.",
        ],
      },
      {
        heading: "What our first release covers",
        paragraphs: [
          `Our standard price for one agreed working feature in two weeks is ${money(ladderPrices.slice)}. The useful question is whether the feature can be released and tested on its own. Ask for the exact path you will be able to try at the end.`,
          `If the idea needs payouts to several organisers, refunds and a reporting portal, ask for a separate scope. Our published full-project range is ${closeRange}. Those are bpulse list prices. Our pricing page shows current offers. A team elsewhere may draw the boundary in a different place.`,
        ],
      },
      {
        heading: "How to compare two quotes",
        paragraphs: [
          "Put the two scopes side by side and mark every line that is missing from one. If a line is missing, ask who will pay for it and when.",
          "Ask three questions of each: what is out of scope, what happens if the scope grows, and who owns the code at the end. The answers tell you more than the total.",
          "Check the handover too. Someone will have to release a fix after the first customer finds a bug. Ask both teams to say who does that work and how they charge for it.",
        ],
      },
      {
        heading: "How to keep an MVP small",
        paragraphs: [
          "Cut by hypothesis, not by taste. Write down the one thing the release has to prove, and remove everything that does not prove it. Put the rest on a written list for after launch.",
          "Buy the commodity parts. Do not build the accounts system, the payments system or the admin panel from scratch if a proven service does it. Spend the budget on the part that is actually the idea.",
        ],
      },
    ],
    faq: [
      {
        question: "How much does an MVP cost?",
        answer: `A first release with one working feature is ${money(ladderPrices.slice)} at a fixed price. A full project is a fixed scope between ${money(ladderPrices.closeMin)} and ${money(ladderPrices.closeMax)}, set by scope, integrations and deadlines.`,
      },
      {
        question: "What makes an MVP more expensive?",
        answer:
          "More core features, more integrations, a hard deadline, native mobile, and bespoke design. The word MVP does not change the price.",
      },
      {
        question: "Is a two-week MVP realistic?",
        answer:
          "For a single agreed workflow with the required access in place, it can be. Confirm integrations, data and release approvals before setting the date.",
      },
    ],
  },

  {
    slug: "llm-evaluation",
    title: "How to test whether an LLM feature works",
    description:
      "Test an AI feature with a reusable evaluation set, a simple scoring rubric and a separate check for serious failures. Includes 40 sample cases.",
    h1: "Testing an LLM feature before you ship it",
    intro:
      "A support assistant gets the refund window right nine times, then invents an exception. Decide how you’ll score that tenth answer before you pick a model.",
    authorId: "hassan",
    published: "2026-12-24",
    updated: "2026-12-31",
    takeaways: [
      "Decide what right looks like before you write the prompt.",
      "A model that is right on your data is not the same as a model that is right in a demo.",
      "Have a fallback for the cases the model gets wrong.",
    ],
    related: {
      label: "Prove the model: LLM evaluation",
      href: "/missions/prove-the-model",
    },
    resource: {
      label: "Download the AI evaluation set template",
      href: "/resources/ai-evaluation-set-template.jsonl",
      note: "40 sample cases in seven categories, with expected answers, scoring guidance and an empty score field. JSONL, no signup.",
    },
    sections: [
      {
        heading: "The evaluation comes first",
        paragraphs: [
          "The most common reason an LLM feature fails is that nobody decided what right looks like. The team builds a prompt, demos it on five friendly inputs, and ships. Then real users bring inputs the demo never saw.",
          "Write the evaluation first. It is a list of inputs and the answer you expect, drawn from your real data. If you cannot write the list, you cannot tell whether the feature works.",
        ],
      },
      {
        heading: "Build a set from real inputs",
        paragraphs: [
          "For a first review, choose a small set you can read by hand. Use synthetic cases or inputs you have permission to use, with private details removed. Put restricted examples in approved storage and keep a version identifier beside the test code.",
          "Score them the same way every time. A model that scores 80% on a set is comparable to the next version only if the set did not move.",
          "Write the expected answer in plain language, not as a pattern. If two engineers would disagree about whether an answer is right, the set needs a clearer rule, not a better model.",
        ],
      },
      {
        heading: "The checklist",
        paragraphs: ["Before the feature ships, answer these in writing."],
        list: [
          "What is the one job the model must do, in one sentence?",
          "What does a correct answer look like, in three examples?",
          "What does a wrong answer look like, in three examples?",
          "What happens when the model does not know? What does the user see?",
          "Which inputs must never reach the model, and why?",
          "How will you know it is getting worse after launch?",
        ],
      },
      {
        heading: "Grounding and fallback",
        paragraphs: [
          "If the answer must come from your documents, the model is only as good as the retrieval. Test the retrieval separately from the answer. A good answer from a bad retrieval is a confident mistake.",
          "Every feature needs a fallback. If the model is unsure, say so and offer the human path. A feature that guesses is worse than a form.",
        ],
      },
      {
        heading: "When the evaluation fails",
        paragraphs: [
          "A failing evaluation is useful. It tells you which inputs the model cannot handle, and whether the fix is a better prompt, a different model, more retrieval, or a smaller job.",
          "Do not widen the model's job to cover the failures. Narrow it until it passes, and route the rest to a person. A feature that is right on most inputs and admits the rest is better than one that guesses on all of them.",
        ],
      },
      {
        heading: "Keeping the evaluation honest",
        paragraphs: [
          "Keep a separate set that the people tuning the prompt cannot see. Check both versions on that set. If the model can answer a question several ways, run it more than once and inspect disagreements.",
          "If a single input decides the launch, that input is the product. Test it first, and test it often.",
        ],
      },
      {
        heading: "What to watch after launch",
        paragraphs: [
          "Log the inputs and the outputs you are allowed to keep, and watch for the shapes you did not test. When quality changes, compare the mix of inputs, model version and documents retrieved before changing the prompt.",
          "Re-run the evaluation when you change the model, the prompt or the retrieval. If you cannot re-run it, you cannot tell what changed.",
        ],
      },
    ],
    faq: [
      {
        question: "What is LLM evaluation?",
        answer:
          "A fixed set of real inputs with expected answers, scored the same way each time, so you can tell whether the model is right on your data rather than on a demo.",
      },
      {
        question: "How many examples do I need?",
        answer:
          "Start with enough examples to cover each important task and failure type. The 40 cases here are a practice set. How much evidence you need depends on the harm a mistake could cause and how often it occurs.",
      },
      {
        question: "What should happen when the model is unsure?",
        answer:
          "Say so and offer the human path. A feature that guesses is worse than a form.",
      },
    ],
  },

  {
    slug: "custom-software-development-cost",
    title: "What custom software development costs",
    description:
      "A plain breakdown of what moves a custom software budget: scope, integrations, platforms and deadlines, with the published bands beside each.",
    h1: "What custom software development costs",
    intro:
      "One proposal includes migration and a year of support. The other leaves both to you. Here’s how to put a price on the gap before you sign.",
    authorId: "aneeb",
    published: "2026-12-25",
    updated: "2026-12-31",
    takeaways: [
      "Include migration, training and a full year of support in both proposals.",
      "Record unpriced assumptions separately. Ask who accepts the risk on each one.",
      "Two quotes are only comparable once their scope lists match line for line.",
    ],
    related: { label: "Estimate your first release", href: "/tools/mvp-cost" },
    sections: [
      {
        heading: "Begin with the first ordinary Monday",
        paragraphs: [
          "Picture the first Monday after launch. A member of staff signs in, imports last month’s orders, fixes two rejected rows and sends a report to the finance team. Which parts of that morning does the quote actually cover?",
          "Draw one row for each task. Add a column for the person who accepts it and another for the evidence they need. The finance lead might ask for a total that reconciles to the old report. The engineer who built the importer might only have checked that the file loads. Finding that difference before signing costs very little.",
        ],
      },
      {
        heading: "Separate the first invoice from the first year",
        paragraphs: [
          "Put design, engineering, initial training, migration and launch work in the one-time column. Put hosting, monitoring, support and licence fees in the recurring column. Count an item once. If a supplier includes support for three months, charge the monthly rate only for the remaining nine.",
          "Write the unit next to every variable fee. A price per connected account behaves differently from a price per order. Take one quiet month and one busy month from your own records, then ask each supplier to calculate both bills using the same volumes.",
        ],
      },
      {
        heading: "Price the unknowns separately",
        paragraphs: [
          "An estimate for importing 50,000 orders can hide the actual difficulty. Six incompatible date formats, missing customer identifiers and duplicates can cost more time than reading the rows. Give the team a representative synthetic sample and ask for a list of rejects.",
          "For each unknown, record the assumption, who will check it, the cost if it fails and the last date you can change course. Ask which changes need written approval. If nobody can price a risk yet, leave it open in your comparison. A blank cell and a zero mean very different things.",
        ],
      },
      {
        heading: "Read our published prices in context",
        paragraphs: [
          `At bpulse the standard price for a two-week release with one working feature is ${money(ladderPrices.slice)}. Our full-project range is ${closeRange} for an agreed scope. A five-business-day audit of existing code is ${money(ladderPrices.check)}, credited in full against a build within 30 days.`,
          "These are our list prices in US dollars. Check the pricing page for current offers. Ask for the specific features, environments, launch support and exclusions attached to the figure in your proposal. Keep third-party bills and taxes visible next to it.",
        ],
      },
      {
        heading: "Reconcile the two proposals",
        paragraphs: [
          "Suppose the first supplier quotes $18,000 and the second quotes $21,000. The first leaves migration to you. Your team estimates that work at $2,000. The first also needs $450 a month in support, while the second includes migration and charges $250 a month.",
          "After twelve full months the first option costs $25,400 and the second costs $24,000. The cheaper headline becomes the more expensive year. Change the assumptions in the worksheet above to see how much the result depends on that support agreement.",
          "Before you choose, check whether those two support plans cover the same hours, incidents and response. Ask each supplier to describe the bill for one broken import on a Saturday. Keep that answer with the proposal.",
        ],
      },
    ],
    faq: [
      {
        question: "How much does custom software development cost?",
        answer: `A first release with one working feature is ${money(ladderPrices.slice)} at a fixed price. A full project is a fixed scope between ${money(ladderPrices.closeMin)} and ${money(ladderPrices.closeMax)}, set by scope, integrations, platforms and deadlines.`,
      },
      {
        question: "What makes custom software more expensive?",
        answer:
          "More core features, more integrations, native mobile, a hard deadline and bespoke design. The word custom does not change the price.",
      },
      {
        question: "Why are two quotes not comparable?",
        answer:
          "Because a lower number usually means a shorter scope list. Compare the lists line for line before you compare the totals.",
      },
    ],
  },

  {
    slug: "hire-developers-in-pakistan",
    title: "Hiring software developers in Pakistan",
    description:
      "Plan working hours with a team in Lahore, check who controls the code and ask the right questions about payments, data access and handover.",
    h1: "Hiring software developers in Pakistan",
    intro:
      "It’s 9 am in London. Who’s still at their desk in Lahore? Work out the shared hours, then agree how decisions, access and handover will work.",
    authorId: "aneeb",
    published: "2026-12-25",
    updated: "2026-12-31",
    takeaways: [
      "Lahore is four or five hours ahead of London and three or four hours ahead of Berlin, depending on the date.",
      "Agree who can make a decision after one team signs off.",
      "Ask who owns the repository, what happens when the scope grows, and who is on call after launch.",
    ],
    related: { label: "The team behind the work", href: "/team" },
    sections: [
      {
        heading: "Try a handover before you sign",
        paragraphs: [
          "Ask for a short written response to a small problem. Imagine your staging site rejects a valid order and the engineer who wrote the checkout is offline. What would the person in Lahore check first? What information would they need from you?",
          "Look for a question you can actually answer, a proposed next step and a named person to take it. Give the same brief to each team. A thoughtful first reply is much easier to compare than two polished introductions.",
        ],
      },
      {
        heading: "The time-zone arithmetic",
        paragraphs: [
          "Lahore stays on Pakistan Standard Time, UTC+5. London moves between GMT and British Summer Time. At 9 am in London it is 2 pm in Lahore in January and 1 pm in July. A team working 9 to 5 in both cities shares three hours in January and four in July.",
          "New York is nine or ten hours behind Lahore. Two conventional 9 to 5 shifts have no overlap, but an agreed later shift in Lahore changes that. Decide whether you actually need the call. A short video, a test link and a written question can carry a routine decision overnight.",
          "For urgent work, name a backup decision maker and agree how to reach them. Repeat the calendar check when daylight saving changes. An invitation that worked all winter can land in the middle of another commitment in spring.",
        ],
      },
      {
        heading: "Who controls the work and the data?",
        paragraphs: [
          "List the accounts for source code, hosting, domains, billing and release approvals. Ask which ones your organisation will control on day one. Include the right to use third-party components and a handover plan if you change supplier.",
          "Draw the path of personal information, including remote access to live systems. Ask your privacy adviser which UK or European transfer rules and safeguards apply to each organisation involved. The location of a server alone cannot answer that question. Use synthetic examples for the initial review.",
        ],
      },
      {
        heading: "Payment and price",
        paragraphs: [
          "Prices in US dollars are the same for every client, wherever the client is. That is a deliberate choice: a published price cannot be negotiated differently depending on who is asking, and it removes the guesswork from the first conversation.",
          `Our standard pricing starts with a free written review, then a ${money(ladderPrices.session)} consultation, a ${money(ladderPrices.check)} code audit and a ${money(ladderPrices.slice)} first release. A full project is a fixed scope between ${money(ladderPrices.closeMin)} and ${money(ladderPrices.closeMax)}. After launch, support runs from ${money(ladderPrices.standingMin)} a month.`,
        ],
      },
      {
        heading: "The questions to ask",
        paragraphs: [
          "Ask these before you sign, and ask for the answers in writing.",
        ],
        list: [
          "Who owns the repository, and who holds the credentials at the end?",
          "Who can access personal information, from where, and which safeguards have we agreed?",
          "What is out of scope, and what happens when the scope grows?",
          "Who is on call after launch, and what does a support month include?",
          "Can you show a codebase you took over, and what did you find?",
        ],
      },
      {
        heading: "What a good answer sounds like",
        paragraphs: [
          "A good answer is specific and a little uncomfortable. It names what is out of scope. It names what the studio could not determine. It gives a range before it gives a number.",
          "A bad answer is fast, confident and total. Nobody can tell you everything about a codebase they have not read, and anyone who does is guessing.",
        ],
      },
    ],
    faq: [
      {
        question: "What time zone is Pakistan in?",
        answer:
          "Pakistan uses UTC+5 year round. Lahore is four or five hours ahead of London and nine or ten hours ahead of New York.",
      },
      {
        question: "Is it safe to outsource software development to Pakistan?",
        answer:
          "Assess the specific team and work. Verify access controls, ownership, incident handling and the exit plan, and get qualified advice on the contract and data transfers.",
      },
      {
        question: "How much does it cost to hire developers in Pakistan?",
        answer: `A first release is ${money(ladderPrices.slice)} at a fixed price, and a full project is a fixed scope between ${money(ladderPrices.closeMin)} and ${money(ladderPrices.closeMax)}. Support after launch starts at ${money(ladderPrices.standingMin)} a month. Hourly staff is not what the studio sells.`,
      },
    ],
  },

  {
    slug: "evaluate-a-development-agency",
    title: "How to evaluate a software development agency",
    description:
      "A written checklist for comparing agencies: what to ask, what to read, and the answers that tell you whether a team can ship.",
    h1: "How to evaluate a development agency",
    intro:
      "Ask the engineer who would work on your project to walk you through a release that went wrong. Then ask what changed the following week.",
    authorId: "aneeb",
    published: "2026-12-25",
    updated: "2026-12-31",
    takeaways: [
      "Read the work, not the website. A repository and a written scope tell you more than a portfolio grid.",
      "Ask what happens when it goes wrong, and whether the answer names a person.",
      "A price without a scope list is not a price. Compare the lists before the totals.",
    ],
    related: { label: "The Check: a five-day code audit", href: "/check" },
    sections: [
      {
        heading: "Start with the work, not the website",
        paragraphs: [
          "Every agency has a good website. The useful evidence is elsewhere: a repository you can read, a written scope you can compare, a codebase they took over and described honestly.",
          "Ask for three things: a piece of work that is still running, a piece of work they had to repair, and a piece of work they walked away from. The third one tells you the most.",
        ],
      },
      {
        heading: "Walk through a change together",
        paragraphs: [
          "A portfolio shows what a team wants you to see. A repository shows what the team actually does: commit history, tests, review culture, the shape of the code.",
          "Ask for a public repository, a studio-owned project or a demonstration the team has permission to share. A supplier protecting somebody else’s private code is doing you a favour. Have the engineer pick a small change and show you the request, the test and the review comments.",
        ],
      },
      {
        heading: "Ask what happens when it goes wrong",
        paragraphs: [
          "Every project has a problem. The question is whether the agency has a way of surfacing it early and a person responsible for it.",
          "Ask: what happens when a release breaks? Who do you call? What is the rollback? If the answer is a ticket queue with no name, the answer is a ticket queue.",
        ],
      },
      {
        heading: "Price is a scope, not a number",
        paragraphs: [
          "Two quotes for the same word are two different products. Put the scope lists side by side and mark every line that is missing from one.",
          "Ask what is out of scope, what happens when the scope grows, and who owns the code at the end. A fixed price with no scope list is a number that will move.",
        ],
      },
      {
        heading: "What a good process looks like",
        paragraphs: [
          "A good process is visible in the artefacts, not in the promise. Ask to see a scope document, a decision log, a release checklist and a rollback procedure. If the agency cannot show one of those, ask why.",
          "Then ask who wrote them. A process written by the person doing the work is different from a process written for the sales deck, and the difference shows in the level of detail and the number of times it has been revised.",
        ],
      },
      {
        heading: "The five questions",
        paragraphs: [
          "Ask these in the first call, and ask for the answers in writing.",
        ],
        list: [
          "Who will do the work, by name, and who scoped it?",
          "What is out of scope, and what is the change process?",
          "Who owns the repository and the credentials at the end?",
          "What happens when a release breaks, and who is on call?",
          "Can you show a codebase you took over, and what did you find?",
        ],
      },
      {
        heading: "The answers that should worry you",
        paragraphs: ["A few answers are worth walking away from."],
        list: [
          "A total price before anyone has read the repository or the requirements.",
          "A team described only by role, with no names.",
          "A guarantee of a date with no scope and no change process.",
          "A refusal to put the ownership and data terms in writing.",
          "A portfolio with no work that is still running.",
        ],
      },
    ],
    faq: [
      {
        question: "How do I evaluate a software development agency?",
        answer:
          "Read the work, ask who will do it by name, ask what is out of scope, and ask what happens when a release breaks. Compare scope lists before totals.",
      },
      {
        question: "What should an agency give me before I sign?",
        answer:
          "A written scope with an out-of-scope list, a fixed price or a published band, the ownership and data terms, and the name of the person who will do the work.",
      },
      {
        question: "Is a low price a warning sign?",
        answer:
          "Ask what accounts for the difference. Reusable software, fewer deliverables and an omitted migration can all produce a smaller quote.",
      },
    ],
  },

  {
    slug: "product-discovery-sprint",
    title: "What happens in a product discovery sprint",
    description:
      "A discovery sprint turns a vague idea into a written scope, a sequence and a price. Here is what it produces and what it costs.",
    h1: "What a product discovery sprint produces",
    intro:
      "A team asks for a dashboard. Watch someone close the books on Friday and you may find they need a reliable export. That’s a useful discovery sprint.",
    authorId: "fizza",
    published: "2026-12-25",
    updated: "2026-12-31",
    takeaways: [
      "Discovery produces four things: a scope, a sequence, a risk list and a price.",
      "It is not a design sprint and it is not a sales call. It ends in a written document.",
      `The studio's discovery starts with a ${money(ladderPrices.session)} session; a code audit is the discovery for an existing codebase.`,
    ],
    related: {
      label: "The Session: ninety minutes on your problem",
      href: "/session",
    },
    sections: [
      {
        heading: "What discovery is for",
        paragraphs: [
          "Discovery is where the expensive decisions get made cheaply. The question is not what to build. It is what must be true before building is worth starting.",
          "A good discovery sprint ends with a document that a builder can price and a buyer can approve. If it ends with a mood board or a slide deck, it has not done the job.",
        ],
      },
      {
        heading: "What it is not",
        paragraphs: [
          "It is not a design sprint. Design starts after the scope is understood, not before. It is also not a sales call, and a discovery that ends with a proposal and no document has skipped the work.",
          "The difference is visible in the output. A sales call produces a price. A discovery produces a scope, and the price follows from it.",
        ],
      },
      {
        heading: "The four outputs",
        paragraphs: ["A discovery sprint should produce four things."],
        list: [
          "A scope: the features in, the features out, and the reason for each.",
          "A sequence: what gets built first, and what has to be true before the next piece starts.",
          "A risk list: the assumptions that could make the plan wrong, and how each one gets tested.",
          "A price: a fixed number or a published band, written down before any code.",
        ],
      },
      {
        heading: "How long it takes and what it costs",
        paragraphs: [
          `For a first conversation, the studio's session is ninety minutes with a senior engineer, at ${money(ladderPrices.session)}, and it ends with a written scope and a range. That is the smallest honest version of discovery.`,
          `For an existing codebase, the discovery is the audit: five days inside the repository, a written verdict of keep, repair or rebuild, and a fixed quote for the repair if you want it. The audit is ${money(ladderPrices.check)} and is credited in full against a build within 30 days.`,
        ],
      },
      {
        heading: "What can go wrong",
        paragraphs: [
          "Discovery goes wrong when it becomes a feature list. The team writes down what the product should do, prices it, and starts. Six weeks later the product does the wrong thing well.",
          "It also goes wrong when the buyer is not in the room. A discovery that interviews the people who will use the product is different from one that interviews the person who approved the budget, and the difference shows in the risk list and in the sequence.",
        ],
      },
      {
        heading: "How to prepare",
        paragraphs: [
          "Bring three things: the problem in your own words, the people who will use the product, and the decision the product is supposed to change. Do not bring a feature list. The feature list is the output.",
          "If you have an existing product, bring access to the repository and the people who built it. The audit cannot read a codebase it cannot see.",
        ],
      },
      {
        heading: "What happens after",
        paragraphs: [
          "The document becomes the scope, and the scope becomes the price. If the decision is to build, the first release is the smallest piece that proves the riskiest assumption.",
          "If the decision is not to build, the document still has value: it is the reason not to, in writing, which is cheaper than finding out during a build.",
        ],
      },
    ],
    faq: [
      {
        question: "What is a product discovery sprint?",
        answer:
          "A short, structured piece of work that turns a vague idea into a written scope, a build sequence, a risk list and a price, before any code is written.",
      },
      {
        question: "How long does discovery take?",
        answer: `The smallest version is a ninety-minute session at ${money(ladderPrices.session)}. For an existing codebase, a five-day audit at ${money(ladderPrices.check)} produces the same kind of document from the repository.`,
      },
      {
        question: "What does discovery produce?",
        answer:
          "A scope with an out-of-scope list, a sequence, a risk list and a price. A document a builder can price and a buyer can approve.",
      },
    ],
  },

  {
    slug: "technical-due-diligence",
    title: "Technical due diligence for a software acquisition",
    description:
      "What a technical review covers before an acquisition: architecture, security, data, tests and the risks that change the price.",
    h1: "Technical due diligence for software",
    intro:
      "The product runs today. Could your team release a fix on Monday if the seller left on Friday? Start the review with that question.",
    authorId: "aneeb",
    published: "2026-12-25",
    updated: "2026-12-31",
    takeaways: [
      "Technical due diligence answers one question: what would it cost to keep this running?",
      "Record who controls access, what the data contains, which tests pass and how a fix reaches users.",
      "A review that cannot read the repository cannot produce a number, only an opinion.",
    ],
    related: { label: "The Check: a five-day code audit", href: "/check" },
    sections: [
      {
        heading: "What technical due diligence is for",
        paragraphs: [
          "A commercial review asks whether the product sells. A technical review asks whether it can keep running, and what that costs. The two answers are different, and a buyer needs both.",
          "The output is a written list of findings, ranked by what would block the acquisition or change its price, with a range for closing each one. It is not a score and it is not a verdict on the team.",
        ],
      },
      {
        heading: "The four areas that move a price",
        paragraphs: ["Most of the value is in four areas."],
        list: [
          "Access and ownership: who holds the repository, the credentials, the domains and the third-party accounts, and whether the seller can hand them over.",
          "Data: what personal data is held, where it lives, what the retention rules are, and whether the transfer is lawful.",
          "Tests and release: whether the release path is repeatable, whether a second engineer can roll back, and whether the tests prove the rules that matter.",
          "Architecture: the boundaries between customers, roles and records, and the decisions that would be expensive to change later.",
        ],
      },
      {
        heading: "What the review produces",
        paragraphs: [
          "A written report with three lists: what works, what is broken and why, and what the review could not determine. The third list is the one that protects the buyer, because it names the questions that need a different kind of diligence.",
          "Each finding carries a range for closing it, not a single number. A fixed number for a codebase the reviewer has not read is a number that will move.",
        ],
      },
      {
        heading: "What the buyer should ask for",
        paragraphs: [
          "Ask for the report before the price is agreed, not after. A review that arrives with the offer is a review that has already been priced.",
          "Then ask the reviewer to name the three findings that would change the number most, and to say what each one would cost to close. That is the conversation that actually moves a deal, and it is the only part of the report a buyer needs to read twice.",
        ],
      },
      {
        heading: "How long it takes",
        paragraphs: [
          "The studio's audit is five business days inside the repository, ending with a written verdict and a fixed quote for the repair if the buyer wants one. For an acquisition, the same five days are spent on the four areas above, with the findings written for a buyer rather than a builder.",
          `The audit is ${money(ladderPrices.check)} and is credited in full against a build within 30 days. A larger review, with a data-room read and a management interview, is scoped in writing before it starts.`,
        ],
      },
      {
        heading: "What a review cannot tell you",
        paragraphs: [
          "It cannot tell you whether the product will sell, whether the team will stay, or whether a market will hold. Those are commercial questions, and they need a different kind of work.",
          "It can tell you whether the code is owned, whether the data is lawful, whether the release is repeatable and whether the architecture will carry the next two years. Those are the questions that change the price, and they are the ones a buyer can act on before signing.",
        ],
      },
    ],
    faq: [
      {
        question: "What is technical due diligence?",
        answer:
          "A read of the repository, the data, the access model and the release path before an acquisition, ending with a written list of findings ranked by what would change the price.",
      },
      {
        question: "How long does technical due diligence take?",
        answer:
          "The studio's standard review is five business days inside the repository. A larger review with a data-room read is scoped in writing before it starts.",
      },
      {
        question: "What does it cost?",
        answer: `The five-day audit is ${money(ladderPrices.check)} and is credited in full against a build within 30 days. An acquisition review is scoped in writing, because the data room and the interviews change the work.`,
      },
    ],
  },
  ...studioGuides,
];

export function readingMinutes(guide: Guide) {
  const words = [
    guide.intro,
    ...guide.sections.flatMap((part) => [
      part.heading,
      ...part.paragraphs,
      ...(part.list ?? []),
    ]),
    ...guide.takeaways,
    ...guide.faq.flatMap((item) => [item.question, item.answer]),
  ]
    .join(" ")
    .trim()
    .split(/\s+/).length;
  return Math.max(1, Math.ceil(words / 200));
}

export const getGuide = (slug: string) =>
  guides.find((guide) => guide.slug === slug);
