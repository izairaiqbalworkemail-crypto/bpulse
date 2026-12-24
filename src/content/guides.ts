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
  /** A downloadable asset that belongs with the guide. */
  resource?: { label: string; href: string; note: string };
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
    resource: {
      label: "Download the AI evaluation set template",
      href: "/resources/ai-evaluation-set-template.jsonl",
      note: "40 cases across six categories, a 0/1/2 rubric and a score field. JSONL, no account, no email.",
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

  {
    slug: "custom-software-development-cost",
    title: "What custom software development costs",
    description:
      "A plain breakdown of what moves a custom software budget: scope, integrations, platforms and deadlines, with the published bands beside each.",
    h1: "What custom software development costs",
    intro:
      "The number is set by scope, not by the label. Here is what moves it, and what does not.",
    authorId: "aneeb",
    published: "2026-12-25",
    updated: "2026-12-25",
    readingMinutes: 8,
    takeaways: [
      "A custom software budget is set by scope, integrations, platforms and deadlines, in that order.",
      "The word custom does not set the price. The number of things that must work does.",
      "Two quotes are only comparable once their scope lists match line for line.",
    ],
    related: { label: "Estimate your first release", href: "/tools/mvp-cost" },
    sections: [
      {
        heading: "The number is a scope, not a label",
        paragraphs: [
          "Custom software is a description of how it is built, not a size. Two products can both be custom and differ by a factor of ten in cost, because one is a single workflow with a login and the other is a marketplace with two sides, payments, an admin and a mobile app.",
          "This is why a published price without a published scope is hard to compare. The floor is real, but it is the floor of one specific scope. Ask what the floor includes before you compare numbers.",
        ],
      },
      {
        heading: "What moves the number",
        paragraphs: ["Five things move a custom software budget more than anything else."],
        list: [
          "The number of core features. Every feature appears in design, frontend, backend and testing at once, so it is not a line item, it is four.",
          "Integrations. Payments, accounts, a third-party API and an AI feature each add real work, and the money and compliance ones add more than the others.",
          "Platforms. Web only is cheaper than native iOS and Android. A shared codebase is cheaper than two native apps, but not free.",
          "The deadline. Compressing the same work costs more, because the same hours are bought sooner and fewer people can do them.",
          "Design. A bespoke design system costs more than a proven component library, and the difference shows in every screen.",
        ],
      },
      {
        heading: "What does not move the number",
        paragraphs: [
          "The label does not. Calling something an MVP does not make it cheaper, and calling it a v1 does not make it more expensive. The stack matters less than people expect: a boring stack the team knows is cheaper than a fashionable one that needs learning.",
          "Hourly rates matter less than scope. A disciplined scope at a higher rate is usually cheaper than an undisciplined one at a low rate, because the second one grows. The number that matters is the number at the end, not the number on the rate card.",
        ],
      },
      {
        heading: "The published bands",
        paragraphs: [
          "The studio publishes every price. A first release with one working feature is $7,500, fixed, in two weeks. A full project is a fixed scope between $18,000 and $95,000, agreed in writing before any code. A five-day code audit is $1,500, credited in full against a build within 30 days.",
          "Those are the only three numbers a buyer needs to start. Where a scope lands inside the full band is a function of the five things above, and the number for a specific matter is written before any code, not discovered during it.",
        ],
      },
      {
        heading: "How to compare two quotes",
        paragraphs: [
          "Put the two scopes side by side and mark every line that is missing from one. A quote that is $3,000 cheaper usually has a shorter list, not a better price.",
          "Ask three questions of each: what is out of scope, what happens if the scope grows, and who owns the code at the end. The answers tell you more than the total.",
        ],
      },
      {
        heading: "A worked example",
        paragraphs: [
          "Take a founder with one idea and no code. If the first release is one workflow with a login and a database, the honest shape is a two-week first release at a fixed price. Add payments and a third-party API and the same first release becomes a larger scope. Add a second kind of user and it is a product, not a first release.",
          "The mistake is to compare the first release with the product and call the first one cheap. They are different scopes. The only honest comparison is between two scopes with the same list.",
        ],
      },
    ],
    faq: [
      {
        question: "How much does custom software development cost?",
        answer:
          "A first release with one working feature is $7,500 at a fixed price. A full project is a fixed scope between $18,000 and $95,000, set by scope, integrations, platforms and deadlines.",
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
      "What hiring engineers in Pakistan actually involves: time zones, contracts, data transfer, payment and the questions to ask before you commit.",
    h1: "Hiring software developers in Pakistan",
    intro:
      "The honest version: what works, what does not, and the questions to ask before you sign.",
    authorId: "aneeb",
    published: "2026-12-25",
    updated: "2026-12-25",
    readingMinutes: 8,
    takeaways: [
      "Pakistan is UTC+5: four to five hours behind the UK and five to six behind Central Europe, with no same-day overlap with US time zones.",
      "The risk is not the code. It is the contract, the data transfer and the handover.",
      "Ask who owns the repository, what happens when the scope grows, and who is on call after launch.",
    ],
    related: { label: "The team behind the work", href: "/team" },
    sections: [
      {
        heading: "Why Pakistan, honestly",
        paragraphs: [
          "Pakistan has a large engineering population and a strong computer-science pipeline, and the daily rate is lower than in Western Europe or North America. That is the whole of the obvious case, and it is a real one.",
          "It is not the whole case. The reasons to work with a Pakistani studio are the same reasons to work with any studio: the people, the process and the evidence. The reasons to be careful are also the same: the contract, the handover and the distance.",
        ],
      },
      {
        heading: "The time-zone arithmetic",
        paragraphs: [
          "Pakistan is UTC+5. That is four to five hours behind the United Kingdom and five to six hours behind Central Europe, so a working day overlaps for most of its length. With the US it is different: Eastern Time is ten hours behind, so there is no same-day overlap at all.",
          "That does not make a US collaboration impossible. It changes the shape of it. Decisions and reviews happen in written form, overnight, and the handover at the end of a day is the unit of work. A studio that promises a daily call with a US team is promising something the clock does not allow.",
        ],
      },
      {
        heading: "Contracts, ownership and data transfer",
        paragraphs: [
          "The three things that go wrong in an offshore engagement are rarely technical. They are who owns the code, what happens to personal data, and what happens when the scope grows.",
          "Ask for the repository ownership in writing, before any code. Ask where personal data is stored and whether the contract adds Standard Contractual Clauses for EU and UK transfers. Ask what the change process is when the scope grows, because it will grow.",
        ],
      },
      {
        heading: "Payment and price",
        paragraphs: [
          "Prices in US dollars are the same for every client, wherever the client is. That is a deliberate choice: a published price cannot be negotiated differently depending on who is asking, and it removes the guesswork from the first conversation.",
          "The published ladder starts with a free written review, then a $400 consultation, a $1,500 code audit and a $7,500 first release. A full project is a fixed scope between $18,000 and $95,000. After launch, support runs from $900 a month.",
        ],
      },
      {
        heading: "The questions to ask",
        paragraphs: ["Ask these before you sign, and ask for the answers in writing."],
        list: [
          "Who owns the repository, and who holds the credentials at the end?",
          "Where is personal data stored, and does the contract add Standard Contractual Clauses?",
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
          "Pakistan is UTC+5: four to five hours behind the UK and five to six behind Central Europe, with no same-day overlap with US Eastern Time.",
      },
      {
        question: "Is it safe to outsource software development to Pakistan?",
        answer:
          "It is a normal commercial arrangement, provided the contract covers repository ownership, data transfer and the change process. Those three are the real risk, not the distance.",
      },
      {
        question: "How much does it cost to hire developers in Pakistan?",
        answer:
          "A first release is $7,500 at a fixed price, and a full project is a fixed scope between $18,000 and $95,000. Support after launch starts at $900 a month. Hourly staff is not what the studio sells.",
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
      "The checklist we would give a friend, and the answers that separate a team that ships from one that presents.",
    authorId: "aneeb",
    published: "2026-12-25",
    updated: "2026-12-25",
    readingMinutes: 7,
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
        heading: "Read the repository, not the portfolio",
        paragraphs: [
          "A portfolio shows what a team wants you to see. A repository shows what the team actually does: commit history, tests, review culture, the shape of the code.",
          "You do not need to read the code yourself. Ask for the repository and ask who wrote the tests. If the answer is a name, that is a good sign. If the answer is a process, ask for the process in writing.",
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
        paragraphs: ["Ask these in the first call, and ask for the answers in writing."],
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
          "Usually it means a shorter scope list. Compare the lists line for line before you compare the numbers.",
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
      "Discovery is where the expensive decisions get made cheaply. Here is the shape of a good one.",
    authorId: "fizza",
    published: "2026-12-25",
    updated: "2026-12-25",
    readingMinutes: 7,
    takeaways: [
      "Discovery produces four things: a scope, a sequence, a risk list and a price.",
      "It is not a design sprint and it is not a sales call. It ends in a written document.",
      "The studio's discovery starts with a $400 session; a code audit is the discovery for an existing codebase.",
    ],
    related: { label: "The Session: ninety minutes on your problem", href: "/session" },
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
          "For a first conversation, the studio's session is ninety minutes with a senior engineer, at $400, and it ends with a written scope and a range. That is the smallest honest version of discovery.",
          "For an existing codebase, the discovery is the audit: five days inside the repository, a written verdict of keep, repair or rebuild, and a fixed quote for the repair if you want it. The audit is $1,500 and is credited in full against a build within 30 days.",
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
        answer:
          "The smallest version is a ninety-minute session at $400. For an existing codebase, a five-day audit at $1,500 produces the same kind of document from the repository.",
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
      "The technical half of an acquisition, in the order that changes the price.",
    authorId: "aneeb",
    published: "2026-12-25",
    updated: "2026-12-25",
    readingMinutes: 7,
    takeaways: [
      "Technical due diligence answers one question: what would it cost to keep this running?",
      "The findings that move a price are access, data, tests and the release path, in that order.",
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
          "The audit is $1,500 and is credited in full against a build within 30 days. A larger review, with a data-room read and a management interview, is scoped in writing before it starts.",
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
        answer:
          "The five-day audit is $1,500 and is credited in full against a build within 30 days. An acquisition review is scoped in writing, because the data room and the interviews change the work.",
      },
    ],
  },
];

export const getGuide = (slug: string) => guides.find((guide) => guide.slug === slug);