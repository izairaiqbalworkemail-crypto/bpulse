// Evidence and reusable worksheets are kept separate from the original bylines.
export const sources = {
  cost: {
    name: "U.S. Government Accountability Office",
    description:
      "How to document scope, assumptions and uncertainty in a cost estimate.",
    href: "https://www.gao.gov/products/gao-20-195g",
  },
  discovery: {
    name: "GOV.UK Service Manual",
    description:
      "How constraints and user needs shape the decision to continue.",
    href: "https://www.gov.uk/service-manual/agile-delivery/how-the-discovery-phase-works",
  },
  research: {
    name: "GOV.UK user research",
    description: "Where to look for evidence before building a prototype.",
    href: "https://www.gov.uk/service-manual/user-research/user-research-in-discovery",
  },
  procurement: {
    name: "UK Cabinet Office",
    description: "How to compare suppliers and plan for the end of a contract.",
    href: "https://www.gov.uk/government/publications/the-digital-data-and-technology-playbook/the-digital-data-and-technology-playbook-html",
  },
  sre: {
    name: "Google SRE Workbook",
    description: "How to compare a small rollout with a control group.",
    href: "https://sre.google/workbook/canarying-releases/",
  },
  aws: {
    name: "AWS Prescriptive Guidance",
    description:
      "Replacing a system one part at a time and the risks of routing between versions.",
    href: "https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/strangler-fig.html",
  },
  dora: {
    name: "DORA",
    description:
      "Definitions of delivery measures, including change failures and rework.",
    href: "https://dora.dev/guides/dora-metrics/",
  },
  eval: {
    name: "OpenAI evaluation guide",
    description:
      "Designing cases, collecting expert judgements and testing changes.",
    href: "https://developers.openai.com/api/docs/guides/evaluation-best-practices/",
  },
  nist: {
    name: "NIST AI 600-1",
    description:
      "Risks of generative AI, including confident errors and the need for evaluation.",
    href: "https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence",
  },
  ssdf: {
    name: "NIST SP 800-218",
    description:
      "A common vocabulary for asking suppliers about secure software development.",
    href: "https://csrc.nist.gov/pubs/sp/800/218/final",
  },
  eu: {
    name: "European Commission",
    description: "Mechanisms for international transfers of personal data.",
    href: "https://commission.europa.eu/law/law-topic/data-protection/international-dimension-data-protection/rules-international-data-transfers_en",
  },
  uk: {
    name: "UK Information Commissioner’s Office",
    description:
      "When allowing access from another country can be a restricted transfer.",
    href: "https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/international-transfers/quick-reference-faqs/",
  },
  tz: {
    name: "IANA time zone database",
    description: "The civil time rules behind named zones.",
    href: "https://www.iana.org/time-zones",
  },
  lahore: {
    name: "Time and Date",
    description: "Local time and clock changes in Lahore.",
    href: "https://www.timeanddate.com/time/zone/pakistan/lahore",
  },
  buy: {
    name: "GOV.UK technology guidance",
    description: "Which costs to include when choosing a purchasing strategy.",
    href: "https://www.gov.uk/guidance/define-your-purchasing-strategy",
  },
  survey: {
    name: "Stack Overflow Developer Survey 2025",
    description:
      "Responses to the question about trust in the accuracy of AI output.",
    href: "https://survey.stackoverflow.co/2025/ai/",
  },
  methods: {
    name: "Survey methodology",
    description:
      "How Stack Overflow recruited respondents and where this limits the findings.",
    href: "https://survey.stackoverflow.co/2025/methodology/",
  },
  pricing: {
    name: "bpulse list prices",
    description: "Scope, standard fees and any current offers.",
    href: "/pricing",
  },
} as const;

export type Topic = "Costs & scope" | "Hiring" | "Code & launch" | "AI";
export type Worksheet = "quotes" | "hours" | "score";
export type Notes = {
  volume: string;
  topic: Topic;
  cover: [string, string];
  terms: string;
  prompt: string;
  sources: (keyof typeof sources)[];
  next: string;
  checklist: string[];
  example:
    | { title: string; headings: string[]; rows: string[][]; note: string }
    | Worksheet;
};

export const guideNotes: Record<string, Notes> = {
  "keep-repair-rebuild": {
    volume: "01",
    topic: "Code & launch",
    cover: ["Keep, repair", "or rebuild?"],
    terms: "legacy rewrite audit refactor rescue stalled app codebase",
    prompt:
      "Find the first point where a small change stops. Decide what’s worth replacing.",
    sources: ["aws", "dora", "pricing"],
    next: "technical-due-diligence",
    example: {
      title: "Three ways an invoice can get stuck",
      headings: ["What you find", "First move", "Evidence to ask for"],
      rows: [
        [
          "The change passed tests but needs sign-off.",
          "Keep",
          "One named approver and a release date.",
        ],
        [
          "A retry creates a duplicate invoice.",
          "Repair",
          "A test showing the same request now creates one invoice.",
        ],
        [
          "The billing system can’t represent two tax regions.",
          "Test a replacement",
          "Compare both systems on the same invoices, then rehearse switching back.",
        ],
      ],
      note: "A replacement here might be one billing component. Check how the old and new parts share data before committing to a wider change.",
    },
    checklist: [
      "Pick one change that failed to reach users.",
      "Ask a second engineer to run it from the written setup notes.",
      "Record the first broken step and reproduce it with test data.",
      "Price the smallest repair, including a regression test.",
      "Include migration, parallel running and a fallback in any replacement estimate.",
    ],
  },
  "mvp-cost": {
    volume: "02",
    topic: "Costs & scope",
    cover: ["The cost", "of an MVP"],
    terms:
      "startup pricing budget first release minimum viable product prototype quote calculator",
    prompt:
      "Turn a workshop booking idea into one feature you can put in front of customers.",
    sources: ["pricing", "discovery", "cost"],
    next: "product-discovery-sprint",
    example: {
      title: "The last seat in a workshop",
      headings: ["Request", "Release one", "What would change it?"],
      rows: [
        [
          "Reserve a place",
          "One booking link and a confirmation",
          "Two people try to book the last seat.",
        ],
        [
          "Take payment",
          "Send an invoice manually",
          "People reserve seats and fail to attend.",
        ],
        [
          "Manage a waiting list",
          "Let the organiser contact people",
          "Cancellations leave valuable places empty.",
        ],
      ],
      note: "This version tests whether people reserve a place. If willingness to pay is the question, a real payment step belongs in the first release.",
    },
    checklist: [
      "Name the person and the one thing they need to finish.",
      "Write the question this release has to answer.",
      "Specify what happens when two people want the last item.",
      "Decide which steps a person can handle manually.",
      "List what you will defer and what evidence would bring it back.",
    ],
  },
  "llm-evaluation": {
    volume: "03",
    topic: "AI",
    cover: ["Testing an", "AI feature"],
    terms:
      "machine learning artificial intelligence hallucination model RAG bot LLM JSONL assessment rubric score accuracy test",
    prompt:
      "Score 40 sample cases and see which failures a strong average can hide.",
    sources: ["survey", "methods", "eval", "nist"],
    next: "software-launch-checklist",
    example: "score",
    checklist: [
      "Describe the model’s job in a single sentence.",
      "Create an accepted answer, a partial answer and a failure for each task.",
      "Give reviewers an independent set of cases.",
      "Flag serious failures separately from the average score.",
      "Test what a person sees when an answer needs human review.",
      "Repeat the comparison when the prompt, model or source material changes.",
    ],
  },
  "custom-software-development-cost": {
    volume: "04",
    topic: "Costs & scope",
    cover: ["Comparing", "two quotes"],
    terms:
      "custom pricing software development budget proposals year cost estimate compare calculator supplier",
    prompt:
      "Add migration and support to two proposals. See which costs less in year one.",
    sources: ["cost", "pricing", "buy"],
    next: "build-or-buy-software",
    example: "quotes",
    checklist: [
      "Give both suppliers the same sample task and volume.",
      "Check whether migration, training and handover are included.",
      "Price the missing one-time work separately.",
      "Add recurring fees and any support months you must pay for.",
      "Ask who approves changes and what happens if a key assumption fails.",
    ],
  },
  "hire-developers-in-pakistan": {
    volume: "05",
    topic: "Hiring",
    cover: ["Working", "with Lahore"],
    terms:
      "offshore remote outsourcing timezone time zone overlap hire Pakistan London New York Berlin",
    prompt:
      "Check your shared working hours with Lahore and plan the handover between shifts.",
    sources: ["lahore", "tz", "uk", "eu", "pricing"],
    next: "evaluate-a-development-agency",
    example: "hours",
    checklist: [
      "Compare shared time in January and July.",
      "Name a decision maker on each side and a backup for urgent work.",
      "Agree what the team writes at the end of each shift.",
      "List who controls the repository, hosting and billing accounts.",
      "Review remote data access and transfer requirements with an adviser.",
    ],
  },
  "evaluate-a-development-agency": {
    volume: "06",
    topic: "Hiring",
    cover: ["Choosing", "a studio"],
    terms:
      "supplier vendor hiring developer questions selection outsourcing proposal due diligence",
    prompt:
      "Five questions to ask a development team, with examples of evidence to look for.",
    sources: ["procurement", "ssdf"],
    next: "custom-software-development-cost",
    example: {
      title: "Ask for a demonstration",
      headings: ["Claim", "Ask to see", "Listen for"],
      rows: [
        [
          "We test every release.",
          "A test that caught a mistake.",
          "What the team changed afterwards.",
        ],
        [
          "You own the code.",
          "A sample handover inventory.",
          "Accounts you will control and any licence limits.",
        ],
        [
          "We handle emergencies.",
          "A redacted incident timeline.",
          "The first decision, who made it and what it cost.",
        ],
      ],
      note: "Offer to use a public project or a dummy account. A team should be able to demonstrate its process without sharing a previous customer’s private material.",
    },
    checklist: [
      "Meet the engineer who will make the first change.",
      "Review an example the team has permission to share.",
      "Ask for exclusions and the process for changing scope.",
      "Walk through an incident and identify the person on call.",
      "Get ownership and exit arrangements in writing.",
    ],
  },
  "product-discovery-sprint": {
    volume: "07",
    topic: "Costs & scope",
    cover: ["Product", "discovery"],
    terms:
      "sprint planning requirements research workshop prototype idea specification startup",
    prompt:
      "Turn a request for a dashboard into a test you can run before paying for a build.",
    sources: ["discovery", "research", "pricing"],
    next: "mvp-cost",
    example: {
      title: "Does finance need a dashboard?",
      headings: ["Step", "What you do", "What you learn"],
      rows: [
        [
          "Observe",
          "Watch the Friday reconciliation.",
          "Staff copy the same four columns.",
        ],
        [
          "Test",
          "Prepare one export from sample orders.",
          "Finance still has to match partial refunds.",
        ],
        [
          "Decide",
          "Add a refund reference and repeat.",
          "If the totals reconcile, trial the export for a week.",
        ],
      ],
      note: "This example gives the team a reason to stop. If a reliable export solves the problem, the dashboard can wait.",
    },
    checklist: [
      "Bring the last example of the task going wrong.",
      "Observe someone doing it with their current tools.",
      "Write the most expensive assumption in plain language.",
      "Choose a test and a result that would make you stop.",
      "Name the decision maker and the date for the next step.",
    ],
  },
  "technical-due-diligence": {
    volume: "08",
    topic: "Code & launch",
    cover: ["Technical", "due diligence"],
    terms:
      "acquisition audit buyer handover investment security repository ownership",
    prompt:
      "Check whether a new owner could run the product after the original team leaves.",
    sources: ["ssdf", "sre", "procurement", "pricing"],
    next: "keep-repair-rebuild",
    example: {
      title: "What a buyer can actually verify",
      headings: ["Claim", "Request", "Open question"],
      rows: [
        [
          "We have backups.",
          "A recent restore rehearsal.",
          "Did the restored records reconcile?",
        ],
        [
          "Anyone can release.",
          "A second engineer running a test release.",
          "Whose personal account is still needed?",
        ],
        [
          "The code transfers.",
          "An inventory of components and licences.",
          "Which rights need separate approval?",
        ],
      ],
      note: "Tag each finding as observed, reported or unverified. Ask counsel to review rights and obligations. An engineering review can flag missing evidence.",
    },
    checklist: [
      "Map who owns the systems and third-party accounts.",
      "Watch a second engineer release a small change in a test environment.",
      "Check a restore rehearsal against expected data.",
      "Record component licences and outstanding approvals.",
      "Assign an owner, cost range and deadline to each unresolved risk.",
    ],
  },
  "build-or-buy-software": {
    volume: "09",
    topic: "Costs & scope",
    cover: ["Build it", "or buy it?"],
    terms:
      "saas tools purchase build vs buy seats licence subscription calculator ownership vendor",
    prompt:
      "See how five extra paid seats can change a three-year software decision.",
    sources: ["buy", "cost", "procurement"],
    next: "custom-software-development-cost",
    example: {
      title: "When the cheaper option changes",
      headings: ["Paid seats", "Buy over 36 months", "Build over 36 months"],
      rows: [
        ["20", "$35,400", "$42,000"],
        ["25", "$43,500", "$42,000"],
        ["30", "$51,600", "$42,000"],
      ],
      note: "Example in USD. Buying costs $3,000 to set up plus $45 per seat each month. Building costs $24,000 plus $500 per month. Both assume flat prices and exclude taxes and switching costs.",
    },
    checklist: [
      "Test an awkward everyday task in the product you can buy.",
      "Count paid seats in a quiet month and a busy month.",
      "Include setup, internal time and ongoing support.",
      "Change the biggest assumption and repeat the comparison.",
      "Export a sample and check whether another system can read the relationships.",
    ],
  },
  "software-launch-checklist": {
    volume: "10",
    topic: "Code & launch",
    cover: ["The first hour", "after launch"],
    terms:
      "release checklist rollback risk launch reliability QA production monitor canary",
    prompt:
      "Track one booking from customer to desk. Decide when to pause a rollout.",
    sources: ["sre", "dora"],
    next: "llm-evaluation",
    example: {
      title: "Two versions, one booking desk",
      headings: ["Over the same hour", "Current version", "New version"],
      rows: [
        ["Booking attempts", "200", "40"],
        ["Confirmations sent", "180", "36"],
        ["Visible at the desk on time", "180", "34"],
      ],
      note: "Both confirm 90% of attempts. Two confirmed bookings are missing at the desk on the new version. Investigate those references before expanding. This small example cannot establish a long-term failure rate.",
    },
    checklist: [
      "Follow a booking from submission to the staff schedule.",
      "Record the current baseline for the same time window.",
      "Choose who can pause the release and under what conditions.",
      "Rehearse reading new records with the previous version.",
      "Reconcile accepted work before retrying it.",
      "Leave the next shift a named owner and a time to check again.",
    ],
  },
};
