import type { Field, Script } from "@/lib/conversation/types";
import { getSpecialist, specialists } from "@/content/specialists";

const YES_NO = [
  { id: "yes", label: "Yes" },
  { id: "no", label: "No" },
  { id: "unsure", label: "I don't know yet" },
] as const;

function identity(): Field {
  return {
    name: "identity",
    ask: "Where should we send our reply?",
    kind: "identity",
    required: true,
  };
}

function banner(first: string): string {
  return `The studio will review your enquiry about ${first}’s area of work and confirm who can help.`;
}

function script(
  id: string,
  first: string,
  fields: Field[],
): Script {
  return {
    id,
    source: id,
    banner: banner(first),
    fields: [...fields, identity()],
  };
}

export const BRIEF_LABEL: Record<string, string> = {
  product: "Building",
  state: "State",
  deployed: "Deployed",
  firstDeploy: "First deploy",
  nextShip: "Next ship",
  pipeline: "Pipeline",
  model: "Model",
  realData: "Real data",
  evals: "Evals",
  scope: "Scope",
  whoLeft: "Who's left",
  docsLeft: "What's written down",
  architecture: "Architecture",
  refuse: "Out of scope",
  lastTwenty: "Scope",
  fieldUse: "In the field",
  tested: "Tested",
  interface: "Interface",
  legal: "Legal",
  people: "Audience",
  trust: "Trust",
  deadline: "Timeline",
  name: "Contact",
  email: "Contact",
};

export const directScripts: Record<string, Script> = {
  aneeb: script("direct-aneeb", "Aneeb", [
    {
      name: "product",
      ask: "What are you building?",
      kind: "textarea",
      required: true,
      placeholder: "The product, in a sentence.",
    },
    {
      name: "scope",
      ask: "How clearly have you defined the work?",
      kind: "chips",
      required: true,
      chips: [
        { id: "scoped", label: "We have a clear scope" },
        { id: "not-scoped", label: "We need help with scope" },
        { id: "idea", label: "It's still an idea" },
      ],
    },
    {
      name: "whoLeft",
      ask: "Who is working on it today?",
      kind: "chips",
      required: true,
      chips: [
        { id: "still", label: "The original team" },
        { id: "left", label: "The team moved on" },
        { id: "mixed", label: "Part of the original team" },
      ],
    },
    {
      name: "docsLeft",
      ask: "What documentation could help a new engineer understand the product?",
      kind: "textarea",
      required: true,
      placeholder: "For example, an architecture diagram or a setup guide.",
      when: (answers) => answers.whoLeft === "left" || answers.whoLeft === "mixed",
    },
    {
      name: "state",
      ask: "Where does it live today?",
      kind: "chips",
      required: true,
      chips: [
        { id: "demo", label: "Demo" },
        { id: "staging", label: "Staging" },
        { id: "live", label: "Live" },
      ],
    },
    {
      name: "deadline",
      ask: "Is there a deadline we should plan for?",
      kind: "textarea",
      required: true,
      placeholder: "A launch, a milestone or a flexible timeline.",
    },
  ]),
  hassan: script("direct-hassan", "Hassan", [
    {
      name: "product",
      ask: "What are you building?",
      kind: "textarea",
      required: true,
      placeholder: "One or two lines.",
    },
    {
      name: "deployed",
      ask: "Has this ever been deployed to production, even once?",
      kind: "chips",
      required: true,
      chips: [
        { id: "never", label: "Never" },
        { id: "once", label: "Once" },
        { id: "it-does", label: "It does" },
      ],
    },
    {
      name: "firstDeploy",
      ask: "What needs to happen before the first release?",
      kind: "textarea",
      required: true,
      placeholder: "Describe any blockers without including credentials.",
      when: (answers) => answers.deployed === "never",
    },
    {
      name: "nextShip",
      ask: "What happens when you try to ship the next one?",
      kind: "textarea",
      required: true,
      placeholder: "Where does the process slow down or fail?",
      when: (answers) => answers.deployed === "once" || answers.deployed === "it-does",
    },
    {
      name: "pipeline",
      ask: "Who owns the pipeline today?",
      kind: "textarea",
      required: true,
      placeholder: "An internal team, a vendor or nobody yet.",
    },
    {
      name: "deadline",
      ask: "Is there a deadline we should plan for?",
      kind: "textarea",
      required: true,
      placeholder: "Or none.",
    },
  ]),
  kamran: script("direct-kamran", "Kamran", [
    {
      name: "system",
      ask: "What is behaving badly in production?",
      kind: "textarea",
      required: true,
      placeholder: "The slow request, the queue that will not drain, the deploy that scares you.",
    },
    {
      name: "evidence",
      ask: "What does the telemetry show today?",
      kind: "chips",
      required: true,
      chips: [
        { id: "nothing", label: "Nothing useful" },
        { id: "partial", label: "Some dashboards" },
        { id: "solid", label: "It is solid" },
      ],
    },
    {
      name: "release",
      ask: "How does a release reach production?",
      kind: "chips",
      required: true,
      chips: [
        { id: "manual", label: "By hand" },
        { id: "pipeline", label: "A pipeline" },
        { id: "mixed", label: "A mix of both" },
      ],
    },
  ]),
  najiullah: script("direct-najiullah", "NajiUllah", [
    {
      name: "product",
      ask: "What is the model supposed to do?",
      kind: "textarea",
      required: true,
      placeholder: "The decision it is meant to make.",
    },
    {
      name: "model",
      ask: "Does your product use a language or machine learning model?",
      kind: "chips",
      required: true,
      chips: [
        { id: "yes", label: "There is a model" },
        { id: "planned", label: "We're about to add one" },
        { id: "no", label: "No model involved" },
      ],
    },
    {
      name: "realData",
      ask: "Does the model behave differently on real data than in testing?",
      kind: "textarea",
      required: true,
      placeholder: "What it gets wrong outside the demo set.",
      when: (answers) => answers.model === "yes" || answers.model === "planned",
    },
    {
      name: "evals",
      ask: "Do you have a way to evaluate the output?",
      kind: "chips",
      required: true,
      chips: YES_NO,
      when: (answers) => answers.model === "yes" || answers.model === "planned",
    },
    {
      name: "deadline",
      ask: "Is there a deadline we should plan for?",
      kind: "textarea",
      required: true,
    },
  ]),
  zaira: script("direct-zaira", "Zaira", [
    {
      name: "product",
      ask: "Which workflow or integration do you need help with?",
      kind: "textarea",
      required: true,
    },
    {
      name: "architecture",
      ask: "How is the architecture documented?",
      kind: "chips",
      required: true,
      chips: [
        { id: "written", label: "Written" },
        { id: "head", label: "Known by the team" },
        { id: "none", label: "None yet" },
      ],
    },
    {
      name: "refuse",
      ask: "What should stay outside the scope of this work?",
      kind: "textarea",
      required: true,
      placeholder: "For example, replacing a CRM that your team already uses.",
    },
    {
      name: "whoLeft",
      ask: "Who holds the architecture today?",
      kind: "chips",
      required: true,
      chips: [
        { id: "named", label: "A named person" },
        { id: "left", label: "The team moved on" },
        { id: "none", label: "Nobody, really" },
      ],
    },
    {
      name: "deadline",
      ask: "Is there a deadline we should plan for?",
      kind: "textarea",
      required: true,
    },
  ]),
  fizza: script("direct-fizza", "Fizza", [
    {
      name: "product",
      ask: "What would you like to discuss with Fizza?",
      kind: "textarea",
      required: true,
    },
    {
      name: "lastTwenty",
      ask: "Which parts of the product need architecture or implementation work?",
      kind: "textarea",
      required: true,
    },
    {
      name: "state",
      ask: "Where does it live today?",
      kind: "chips",
      required: true,
      chips: [
        { id: "demo", label: "Demo" },
        { id: "staging", label: "Staging" },
        { id: "live", label: "Live" },
      ],
    },
    {
      name: "whoLeft",
      ask: "Which members of the original team are involved?",
      kind: "chips",
      required: true,
      chips: [
        { id: "still", label: "The original team" },
        { id: "left", label: "The team moved on" },
        { id: "mixed", label: "Part of the original team" },
      ],
    },
    {
      name: "deadline",
      ask: "Is there a deadline we should plan for?",
      kind: "textarea",
      required: true,
    },
  ]),
  mehak: script("direct-mehak", "Mehak", [
    {
      name: "product",
      ask: "Which requirements need clarification?",
      kind: "textarea",
      required: true,
    },
    {
      name: "scope",
      ask: "Has your team agreed on a system design?",
      kind: "chips",
      required: true,
      chips: [
        { id: "signed", label: "Signed off" },
        { id: "guessing", label: "Still exploring" },
      ],
    },
    {
      name: "state",
      ask: "Is compliance a constraint, or the product?",
      kind: "chips",
      required: true,
      chips: [
        { id: "constraint", label: "A constraint" },
        { id: "product", label: "The product" },
        { id: "neither", label: "Neither yet" },
      ],
    },
    {
      name: "deadline",
      ask: "Is there a deadline we should plan for?",
      kind: "textarea",
      required: true,
    },
  ]),
  moiz: script("direct-moiz", "Moiz", [
    {
      name: "product",
      ask: "What needs to change in the stack?",
      kind: "textarea",
      required: true,
    },
    {
      name: "architecture",
      ask: "Is the change a page, an API, or both?",
      kind: "chips",
      required: true,
      chips: [
        { id: "page", label: "The page" },
        { id: "api", label: "The API" },
        { id: "both", label: "Both" },
      ],
    },
    {
      name: "deadline",
      ask: "Is there a deadline we should plan for?",
      kind: "textarea",
      required: true,
    },
  ]),
  aleena: script("direct-aleena", "Aleena", [
    {
      name: "product",
      ask: "What should people see?",
      kind: "textarea",
      required: true,
      placeholder: "The page, the flow, the screen.",
    },
    {
      name: "interface",
      ask: "Which parts of the experience are missing?",
      kind: "textarea",
      required: true,
    },
    {
      name: "state",
      ask: "Are you building a new feature or improving an existing one?",
      kind: "chips",
      required: true,
      chips: [
        { id: "new", label: "New" },
        { id: "repair", label: "Repair" },
      ],
    },
    {
      name: "deadline",
      ask: "Is there a deadline we should plan for?",
      kind: "textarea",
      required: true,
    },
  ]),
  hamza: script("direct-hamza", "Hamza", [
    {
      name: "legal",
      ask: "Which document or handover are you asking about?",
      kind: "textarea",
      required: true,
      placeholder: "Describe the type of agreement. Leave out confidential terms.",
    },
    {
      name: "scope",
      ask: "Is IP assignment documented?",
      kind: "chips",
      required: true,
      chips: [
        { id: "written", label: "In writing" },
        { id: "handshake", label: "Verbal agreement" },
        { id: "none", label: "Nothing yet" },
      ],
    },
    {
      name: "deadline",
      ask: "When do you need to complete the paperwork?",
      kind: "textarea",
      required: true,
    },
  ]),
  madiha: script("direct-madiha", "Madiha", [
    {
      name: "people",
      ask: "Who are you trying to reach through search or app stores?",
      kind: "textarea",
      required: true,
    },
    {
      name: "trust",
      ask: "How do you measure whether people find and use your product?",
      kind: "textarea",
      required: true,
    },
    {
      name: "deadline",
      ask: "Is there a deadline we should plan for?",
      kind: "textarea",
      required: true,
    },
  ]),
};

export const aboutDirectScript: Script = {
  id: "direct-about",
  source: "about-crew",
  banner:
    "The studio will review your answers and reply by email.",
  fields: [
    {
      name: "product",
      ask: "What kind of product are you sitting with?",
      kind: "textarea",
      required: true,
      placeholder: "Enough that Aneeb can tell if we are the door.",
    },
    {
      name: "deployed",
      ask: "Has anyone you trust seen it run outside a laptop?",
      kind: "chips",
      required: true,
      chips: [
        { id: "no", label: "No" },
        { id: "staging", label: "Staging" },
        { id: "live", label: "Live" },
      ],
    },
    {
      name: "model",
      ask: "Does your product use a language or machine learning model?",
      kind: "chips",
      required: true,
      chips: [
        { id: "yes", label: "There is a model" },
        { id: "no", label: "No model involved" },
      ],
    },
    {
      name: "realData",
      ask: "Does it behave differently on real data than in testing?",
      kind: "textarea",
      required: true,
      when: (answers) => answers.model === "yes",
    },
    {
      name: "trust",
      ask: "What would make you trust a studio with it?",
      kind: "textarea",
      required: true,
    },
    identity(),
  ],
};

export const ABOUT_ASKED_BY: Record<string, string> = {
  product: "aneeb",
  deployed: "hassan",
  model: "najiullah",
  realData: "najiullah",
  trust: "zaira",
  identity: "aneeb",
};

export function askedByFor(scriptId: string, fieldName: string): string {
  if (scriptId === "direct-about") {
    return ABOUT_ASKED_BY[fieldName] ?? "aneeb";
  }
  const id = scriptId.replace(/^direct-/, "");
  return specialists.some((person) => person.id === id) ? id : "aneeb";
}

export function getDirectScript(specialistId: string): Script {
  const found = directScripts[specialistId];
  if (!found) {
    const person = getSpecialist(specialistId);
    const first = person.name.split(" ")[0] ?? person.name;
    return script(`direct-${specialistId}`, first, [
      {
        name: "product",
        ask: "What should we read?",
        kind: "textarea",
        required: true,
      },
      {
        name: "deadline",
        ask: "Is there a deadline we should plan for?",
        kind: "textarea",
        required: true,
      },
    ]);
  }
  return found;
}

export function everySpecialistHasAScript() {
  return specialists.every((person) => Boolean(directScripts[person.id]));
}
