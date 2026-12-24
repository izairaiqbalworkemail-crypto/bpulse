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
  authorId: string;
  published: string;
  updated: string;
  readingMinutes: number;
  sections: GuideSection[];
  takeaways: string[];
  related: { label: string; href: string };
  faq: { question: string; answer: string }[];
};

export const guides: Guide[] = [
  {
    slug: "keep-repair-rebuild",
    title: "Keep, repair or rebuild a stalled codebase",
    description:
      "A stalled codebase usually has one of three problems. Here is how to tell which, what each fix costs, and when a rewrite is the wrong answer.",
    h1: "Keep, repair or rebuild",
    intro:
      "A codebase that will not ship is usually one of three problems. This guide helps you tell which before you spend on a rewrite.",
    authorId: "aneeb",
    published: "2026-12-24",
    updated: "2026-12-24",
    readingMinutes: 8,
    takeaways: [
      "Most stalled projects are not a technology problem. They are a scope, ownership or handover problem.",
      "A rewrite is the most expensive of the three options and the least likely to fix a scope problem.",
      "Read the repository before anyone quotes you a number.",
    ],
    related: { label: "The Check: a five-day code audit", href: "/check" },
    sections: [
      {
        heading: "Why most stalled projects stall",
        paragraphs: [
          "When a product stops shipping, the first question is usually about the stack. Is it the framework, the database, the release process? In the codebases we audit, it almost never is. The project stalls because the scope grew without anyone deciding what to cut, because the person who understood it left, or because nobody has been allowed to say that a part of it does not work.",
          "That matters because the three fixes cost very different amounts. A scope problem is fixed by deciding and cutting. An ownership problem is fixed by reading and documenting. A technology problem is fixed by changing code. Only one of those is a rewrite.",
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
          "The published band for a full project is $18,000 to $95,000, fixed scope. A rebuild sits at the top of that band, because it carries all of the above. A repair usually sits below it. Knowing which one you are buying is the whole point of reading the repository first.",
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
      "The number is set by scope, not by the label. Here is what actually moves an MVP budget.",
    authorId: "aneeb",
    published: "2026-12-24",
    updated: "2026-12-24",
    readingMinutes: 7,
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
          "This is why published \"MVP from\" prices are hard to compare. The floor is real, but it is the floor of one specific scope. Ask what the floor includes before you compare numbers.",
        ],
      },
      {
        heading: "What actually moves the number",
        paragraphs: [
          "Five things move an MVP budget more than anything else.",
        ],
        list: [
          "The number of core features. Every feature shows up in design, frontend, backend and testing at once.",
          "Integrations. Payments, accounts, a third-party API and an AI feature each add real work, and the money and compliance ones add more.",
          "The deadline. Compressing the same work costs more, because the same hours are bought sooner.",
          "Platforms. Web only is cheaper than native iOS and Android.",
          "Design. A bespoke design system costs more than a proven component library.",
        ],
      },
      {
        heading: "What does not move the number",
        paragraphs: [
          "The label does not. Calling something an MVP does not make it cheaper, and calling it a v1 does not make it more expensive. The stack matters less than people expect: a boring stack that the team knows is cheaper than an fashionable one that needs learning.",
          "Hourly rates matter less than scope. A disciplined scope at a higher rate is usually cheaper than an undisciplined one at a low rate, because the second one grows.",
        ],
      },
      {
        heading: "A worked example",
        paragraphs: [
          "Take a founder with one idea and no code. If the first release is one workflow with a login and a database, the honest shape is a two-week first release at a fixed price. In the studio's published ladder that is $7,500.",
          "Add payments and a third-party API and the same first release becomes a larger scope. Add a second kind of user and it is a product, not a first release. The published band for a full project is $18,000 to $95,000, and where a scope lands inside it is a function of the five things above.",
        ],
      },
      {
        heading: "How to compare two quotes",
        paragraphs: [
          "Put the two scopes side by side and mark every line that is missing from one. A quote that is $3,000 cheaper usually has a shorter list, not a better price.",
          "Ask three questions of each: what is out of scope, what happens if the scope grows, and who owns the code at the end. The answers tell you more than the total.",
          "Once the lists match, the number is comparable. If they do not match, you are comparing a product with a prototype, and the cheaper one will cost more by the end.",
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
        answer:
          "A first release with one working feature is $7,500 at a fixed price. A full project is a fixed scope between $18,000 and $95,000, set by scope, integrations and deadlines.",
      },
      {
        question: "What makes an MVP more expensive?",
        answer:
          "More core features, more integrations, a hard deadline, native mobile, and bespoke design. The word MVP does not change the price.",
      },
      {
        question: "Is a two-week MVP realistic?",
        answer:
          "For one working feature, yes. It is a beginning, not a finish. It is not a full product.",
      },
    ],
  },

  {
    slug: "llm-evaluation",
    title: "How to test whether an LLM feature works",
    description:
      "An LLM feature is done when it passes an evaluation you wrote before the interface. A practical checklist for testing output quality.",
    h1: "Testing an LLM feature before you ship it",
    intro:
      "Write the evaluation before the interface. Here is the checklist we use to decide whether a model is right.",
    authorId: "hassan",
    published: "2026-12-24",
    updated: "2026-12-24",
    readingMinutes: 7,
    takeaways: [
      "Decide what right looks like before you write the prompt.",
      "A model that is right on your data is not the same as a model that is right in a demo.",
      "Have a fallback for the cases the model gets wrong.",
    ],
    related: { label: "Prove the model: LLM evaluation", href: "/missions/prove-the-model" },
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
          "Twenty to fifty real examples are enough to start. Include the easy ones, the awkward ones and the ones a user will actually type. Keep them in a file next to the code so they change with it.",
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
          "Keep the set in the repository and review it when the product changes. A set nobody updates becomes a set of tests for a product that no longer exists.",
          "If a single input decides the launch, that input is the product. Test it first, and test it often.",
        ],
      },
      {
        heading: "What to watch after launch",
        paragraphs: [
          "Log the inputs and the outputs you are allowed to keep, and watch for the shapes you did not test. A drop in quality is usually a change in the inputs, not a change in the model.",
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
          "Twenty to fifty real examples are enough to start, including the awkward ones. The set grows with the product.",
      },
      {
        question: "What should happen when the model is unsure?",
        answer:
          "Say so and offer the human path. A feature that guesses is worse than a form.",
      },
    ],
  },
];

export const getGuide = (slug: string) => guides.find((guide) => guide.slug === slug);