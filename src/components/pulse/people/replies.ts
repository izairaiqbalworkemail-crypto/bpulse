import type { Guide } from "./guide";

type Reference = { label: string; url: string };
export type Reply = {
  body: string;
  links?: Reference[];
  prompts?: string[];
  project?: string;
  answers?: string[];
  note?: string;
};
const followUp: Record<string, string> = {
  aneeb: "Which decision would you want a person to approve?",
  aleena: "What should someone be able to find or ask inside your product?",
  fizza:
    "Which parts of the current app need to keep working during the change?",
  hamza: "Which service or handover is causing the most uncertainty?",
  hassan: "How do you release today, and what usually goes wrong?",
  madiha:
    "Who do you want to reach and what action should they take on the page?",
  mehak: "Which roles need different access to the same data?",
  moiz: "Can you describe one screen and what you expect it to show?",
  najiullah: "What would a good answer look like for one sample input?",
  zaira:
    "Which two systems need to share data and what should trigger the update?",
};

const coaching: Record<string, string> = {
  aneeb:
    "Pick one decision that could cost a customer money or change their access. Let the model prepare a recommendation, then show its sources and ask a person to approve it before anything changes.",
  aleena:
    "Start with five questions your customers actually ask. For each, identify the passage you’d want the search to find. Compare those results with a keyword search before adding an answer generator.",
  fizza:
    "Start with one task inside the current app, such as drafting a reply for review. Keep permissions in Rails and test the new flow with a small set of anonymized examples.",
  hamza:
    "List the endpoints, who can call them, examples of success and failure, and who maintains each dependency. Have someone outside the team follow those notes in a test environment.",
  hassan:
    "Walk through the last release. Pick a health check that would tell you to stop and rehearse restoring the previous version in a test environment.",
  madiha:
    "Pick one landing page and one action, like submitting an enquiry. Check the search terms bringing visitors there in Search Console, then track completed enquiries by landing page in Analytics.",
  mehak:
    "Map each role to the things it can read, change and approve. Walk through one example where access should be denied, then test the same rule in the API.",
  moiz: "Reproduce the change with one example. Compare the API response to what the screen shows after a save and again after refresh. That narrows the issue to display, caching or saved data.",
  najiullah:
    "Collect representative questions with expected answers. Score retrieval and answer accuracy separately, and include questions where the system should say it doesn’t know.",
  zaira:
    "Choose one event, like a new enquiry. Decide which system owns each field, what counts as a duplicate and how the team should handle failed updates.",
};
const interests: Record<string, RegExp> = {
  aneeb:
    /\b(agents?|llms?|local models?|agentic|approval|product architecture)\b/,
  aleena: /\b(rag|retriev[a-z]*|embeddings?|vectors?|search|llms?)\b/,
  fizza: /\b(rails|ruby|saas|moderni[a-z]+|ai integrations?)\b/,
  hamza: /\b(apis?|handover|backend|endpoints?|ownership)\b/,
  hassan:
    /\b(releases?|rollbacks?|devops|uptime|infrastructure|pipelines?|ci cd)\b/,
  madiha:
    /\b(analytics|search|seo|traffic|leads?|ranking|organic|conversions?|website|google)\b/,
  mehak: /\b(roles?|permissions?|access|security|authorization|compliance)\b/,
  moiz: /\b(frontend|ui|data|react|apis?|screens?|interface)\b/,
  najiullah:
    /\b(model|evaluat[a-z]*|answers?|rag|hallucinat[a-z]*|llms?|retriev[a-z]*)\b/,
  zaira: /\b(crm|integrations?|sync|automation|workflow|saas)\b/,
};
const normalize = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export function greeting(g: Guide): Reply {
  return {
    body: `Hi! I’m ${g.first}’s portfolio assistant. I can help with ${g.focus.slice(0, 2).join(" and ")}, walk you through examples or help you write a brief.`,
    prompts: [
      g.topic,
      "Show me projects",
      "What does it cost?",
      "Help me write a brief",
    ],
  };
}

export function reply(g: Guide, question: string, previous?: Reply): Reply {
  const q = normalize(question);
  const mentions = (s: string) =>
    (" " + q + " ").includes(" " + normalize(s) + " ");
  const contact = {
    label: "Contact the studio",
    url: "/contact?person=" + g.id,
  };
  const services = g.services.map((s) => ({ label: s.name, url: s.url }));
  const projectLinks = g.work.map((p) => ({
    label: p.name,
    url: "/work/" + p.id,
  }));
  const next = ["Show me projects", "Help me write a brief"];
  if (previous?.answers && /^(cancel|stop|cancel brief|start over)$/.test(q))
    return greeting(g);
  if (
    !previous?.answers &&
    /\b(help me write|prepare|draft|create|write|make|build|start) (a |my |the )?(project )?(note|brief)\b/.test(
      q
    )
  ) {
    return {
      body: `Let’s draft a note about ${g.first}’s area of work. What are you building or trying to change? Leave out private details. You’ll review the note before sending.`,
      answers: [],
      prompts: ["Cancel brief"],
    };
  }
  if (previous?.answers) {
    const answers = [...previous.answers, question.trim()];
    if (answers.length === 1)
      return {
        body: followUp[g.id] ?? g.services[0].question,
        answers,
        prompts: ["Cancel brief"],
      };
    if (answers.length === 2)
      return {
        body: "When would you like to get started?",
        answers,
        prompts: [
          "As soon as possible",
          "Next month",
          "Flexible",
          "Cancel brief",
        ],
      };
    const note = `I’d like to discuss a project related to ${g.name}’s work.\n\n${answers[0]}\n\n${answers[1]}\n\nPreferred start — ${answers[2]}`;
    return {
      body: `Here’s your draft. You can edit it on the contact page before sending.\n\n${note}`,
      note,
    };
  }
  const intro = {
    body: g.bio + " " + g.intro,
    links: services,
    prompts: [g.topic, "What tools do you use?"],
  };
  if (/^(hi|hello|hey|salam|help)\b/.test(q) && q.split(" ").length < 4)
    return greeting(g);
  if (
    /\b(real person|who are you|are you (a bot|human|real|ai)|is this you)\b/.test(
      q
    )
  )
    return {
      body: `I’m an automated guide to ${g.name}’s public portfolio. I can answer here on your device. The studio only receives a note if you review and send it.`,
      links: [contact],
      prompts: next,
    };
  if (/\b(upwork|linkedin|github|startupulse|socials?)\b/.test(q)) {
    const links = g.links.filter((l) => mentions(l.label) || /social/.test(q));
    return {
      body: links.length
        ? `Here are ${g.first}’s published links.`
        : "There’s no confirmed link for that account yet. You can ask the studio for an introduction.",
      links: links.length ? links : [contact],
    };
  }
  if (
    /\b(available|availability|hire|join|book|schedule|location|based|timezone|when can|start date|work for|work at)\b/.test(
      q
    )
  )
    return {
      body:
        g.intro + " Include your timing and time zone so the studio can check.",
      links: [contact],
      prompts: ["What should I send?"],
    };
  if (
    /\b(price|prices|costs?|budget|charge|rates?|pricing|how much|hourly|fees?|quote)\b/.test(
      q
    )
  ) {
    const s = g.services.find((s) => mentions(s.name)) ?? g.services[0];
    return {
      body: `For ${s.name.toLowerCase()}, the studio lists ${s.offer} at ${s.price}. That’s a starting option. Scope and availability need confirmation. You can also start with a free written review.`,
      links: [
        { label: s.offer, url: s.href },
        { label: "Free review", url: "/read?person=" + g.id },
      ],
      prompts: ["What should I send?"],
    };
  }
  if (
    /\b(contact|email|phone|call|connect with|talk to|reach|message|start|brief|send|write|introduc\w*|enquir\w*)\b/.test(
      q
    ) &&
    q !== normalize(g.topic)
  )
    return {
      body: `Tell the studio about ${g.writeAbout[0].toLowerCase() + g.writeAbout.slice(1)} ${g.intro}`,
      links: [
        contact,
        { label: "Build a brief", url: "/start?person=" + g.id },
      ],
    };
  const named = g.work.find(
    (p) =>
      mentions(p.name) || mentions(p.id) || mentions(p.name.split(" · ")[0])
  );
  const personal =
    /\b(your|you|his|her|their|she|he)\b/.test(q) || mentions(g.first);
  if (
    !named &&
    personal &&
    /\b(tech stack|tools|skills|programming languages|technologies|stack)\b/.test(
      q
    )
  )
    return {
      body: g.first + "’s toolkit includes " + g.stack.join(", ") + ".",
      links: services,
      prompts: next,
    };
  const follow =
    /\b(more|that|this|it|there|they|how|outcome|result|approach|stack|built|tools|example|technologies|who|credit)\b/.test(
      q
    ) && !mentions("projects");
  const p =
    named ??
    (follow ? g.work.find((p) => p.id === previous?.project) : undefined);
  if (p) {
    const detail = /\b(tools?|tech\w*|stack|built with)\b/.test(q)
      ? p.tools.join(", ") + "."
      : /\b(outcome|result|impact)\b/.test(q)
        ? p.outcome
        : !named || /\b(how|more|approach)\b/.test(q)
          ? p.steps.join(" ")
          : p.scope;
    return {
      body: `${p.name} — ${p.credit ?? `This is a related example. There’s no published credit for ${g.first} on this project.`} ${detail}`,
      links: [{ label: "Explore " + p.name, url: "/work/" + p.id }],
      project: p.id,
      prompts: ["How does it work?", "Which tools?", "What was the outcome?"],
    };
  }
  if (
    /\b(projects?|studies|cases?|portfolio|built|examples?|clients?|work samples|credits?|worked on|show me work)\b/.test(
      q
    )
  ) {
    const credits = g.work.filter((p) => p.credit);
    return {
      body: credits.length
        ? `${g.first} is credited on ${credits.map((p) => p.name).join(" and ")}. Other examples illustrate related skills.`
        : `These examples relate to ${g.first}’s skills. There are no published personal credits on this profile yet. Which example should we explore?`,
      links: projectLinks,
      prompts: g.work.map((p) => p.name),
    };
  }
  if (/\b(philosophy|style|mindset|approach|work like)\b/.test(q))
    return {
      body: `${g.first}’s approach in their own words — “${g.philosophy}” ${g.bio}`,
      prompts: next,
    };
  if (
    q === normalize(g.topic) ||
    (interests[g.id]?.test(q) &&
      !/\b(tools|stack|skills|experience|background|expertise)\b/.test(q))
  )
    return {
      body: coaching[g.id] ?? g.writeAbout,
      links: services,
      prompts: next,
    };
  const service = g.services.find((s) => mentions(s.name));
  if (
    service ||
    /\b(services?|deliverables?|help with|offer|capabilities)\b/.test(q)
  ) {
    const s = service ?? g.services[0];
    return {
      body: `For ${s.name.toLowerCase()}, here’s a good first question. ${s.question} A typical handover includes ${s.deliverable[0].toLowerCase() + s.deliverable.slice(1)}`,
      links: services,
      prompts: next,
    };
  }
  if (/\b(industries|domains?|sectors?)\b/.test(q))
    return {
      body:
        g.first + "’s areas of interest include " + g.domains.join(", ") + ".",
      prompts: next,
    };
  if (
    /\b(tech\w*|stack|skills?|tools?|languages?|expertise|special\w+|frameworks?)\b/.test(
      q
    ) ||
    [...g.stack, ...g.focus, ...g.domains].some(mentions)
  )
    return {
      body: `${g.first} focuses on ${g.focus.join(", ")}. The published toolkit includes ${g.stack.join(", ")}.`,
      links: services,
      prompts: next,
    };
  if (/\b(thanks|thank you)\b/.test(q))
    return {
      body: "You’re welcome. I can help turn your question into a project note when you’re ready.",
      prompts: ["What should I send?"],
    };
  if (
    /\b(who|background|experience|about|what do|what does|what can|how can|bio|more|introduce|work)\b/.test(
      q
    ) ||
    q === normalize(g.first)
  )
    return intro;
  return {
    body: `I can’t verify that from ${g.first}’s portfolio. You can send the studio a question, or we can explore ${g.focus[0].toLowerCase()} together.`,
    links: [contact],
    prompts: [g.topic, ...next],
  };
}
