import { needs } from "@/content/capabilities";
import { ladder } from "@/content/ladder";
import { getProject } from "@/content/projects";

const studies = {
  deepidv: {
    question: "How can you update ID checks without a new app release?",
    answer:
      "A compliance team can reorder checks in a visual editor. Customers see the new steps the next time they sign up.",
  },
  minio: {
    question: "How does an app find the right file in object storage?",
    answer:
      "An object key connects each database entry to its file. The storage service handles the bytes while the app manages metadata.",
  },
  sully: {
    question: "Can a dashboard keep working through a database move?",
    answer:
      "A shared patient record keeps each visit connected as the data moves from Firebase to MongoDB.",
  },
  fullscript: {
    question: "What if stock changes during checkout?",
    answer:
      "A second inventory check catches the change and shows the buyer what’s still available.",
  },
  myusta: {
    question: "Can a customer find a plumber by describing a leak?",
    answer:
      "Search turns a request into a job type and ranks nearby professionals by location and rating.",
  },
  wearmeout: {
    question: "Who approves generated artwork before it goes to print?",
    answer:
      "Separate checks screen the request and the artwork. A person approves the order before printing.",
  },
  boolerize: {
    question: "Can a recruiter reuse a search across different sites?",
    answer:
      "A browser extension keeps suggested queries separate from saved searches, so recruiters can reuse their own filters.",
  },
  relay: {
    question:
      "How does a team pick up a conversation without losing the next step?",
    answer:
      "An internal workspace links each enquiry to the decision, its owner and the next follow-up.",
  },
  nexacare: {
    question: "What information should an AI assistant be allowed to read?",
    answer:
      "A service checks access before sending the assistant only the context needed to answer the question.",
  },
};

type Example = keyof typeof studies;
type Route = {
  id: "new-product" | "existing" | "ai";
  label: string;
  headline: [string, string];
  intro: string;
  work: [Example, Example, Example, Example];
  deliverable: string;
  prompt: string;
  placeholder: string;
  brief: string;
};
const routes: Route[] = [
  {
    id: "new-product",
    label: "New product",
    headline: ["Get your idea", "off the ground."],
    intro:
      "We plan and build web, mobile and AI products. Bring a rough idea, or ask for a second opinion on what your team is building.",
    work: ["deepidv", "boolerize", "relay", "fullscript"],
    deliverable: "One feature in production, ready for your first customers.",
    prompt: "What should your first customer be able to do?",
    placeholder:
      "We’re building a booking app. We want our first customers to find an available time and reserve it.",
    brief: "/start?capability=saas",
  },
  {
    id: "existing",
    label: "Existing product",
    headline: ["Get your launch", "back on track."],
    intro:
      "If the release date keeps slipping, we’ll look through your code with you, find what’s holding it up and help your team ship the next version.",
    work: ["sully", "minio", "fullscript", "deepidv"],
    deliverable:
      "A code review with repair options, risks and a route to release.",
    prompt: "What’s blocking your next release?",
    placeholder:
      "Our checkout works in testing, but orders sometimes fail in production. We need to find out why.",
    brief: "/start?mission=ship-the-last-twenty",
  },
  {
    id: "ai",
    label: "AI integration",
    headline: ["Put AI to work", "for your team."],
    intro:
      "Show us the work your team repeats every day. We’ll build AI into the tools you already use and give people the final say on important decisions.",
    work: ["myusta", "nexacare", "wearmeout", "boolerize"],
    deliverable:
      "One AI feature with test cases and a fallback when the model needs help.",
    prompt: "Which task should AI help with?",
    placeholder:
      "Our support team sorts enquiries by hand. We’d like to suggest a category and let a person confirm it.",
    brief: "/start?mission=model-in-the-product",
  },
];

export const homePaths = routes.map((route) => {
  const need = needs.find((n) => n.id === route.id)!;
  const offer = ladder.find((item) => item.id === need.ladderId)!;
  return {
    ...route,
    need,
    offer,
    example: getProject(route.work[0]),
    stories: route.work.map((id) => ({
      project: getProject(id),
      ...studies[id],
    })),
  };
});
export function homePath(id: string | null) {
  return homePaths.find((path) => path.id === id) ?? homePaths[0];
}

export type HomePath = (typeof homePaths)[number];

const additionalSteps = [
  {
    id: "systems",
    label: "technical challenge",
    deliverable:
      "A written scope, a map of the dependencies and a first assumption to test.",
    prompt: "Where is your system falling short?",
    placeholder:
      "We need to connect a second provider without breaking existing integrations.",
    brief: "/start?mission=compliance-grade",
  },
  {
    id: "run",
    label: "support needs",
    deliverable:
      "Ongoing release support, monitoring and maintenance for a live product.",
    prompt: "What needs attention after launch?",
    placeholder:
      "We need someone to monitor releases and catch regressions in checkout.",
    brief: "/start?capability=devops",
  },
].map((step) => {
  const need = needs.find((item) => item.id === step.id)!;
  return {
    ...step,
    need,
    offer: ladder.find((item) => item.id === need.ladderId)!,
  };
});
export function nextStepFor(id: string) {
  return additionalSteps.find((step) => step.id === id) ?? homePath(id);
}
export type NextStep = ReturnType<typeof nextStepFor>;
