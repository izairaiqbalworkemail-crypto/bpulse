/**
 * Copy for the parent-company Perkly page. Facts come from the Perkly
 * master plan (30 December 2026), the public site, and a live check that day.
 * Profession examples are the prepared drafts from the Perkly companion
 * package. They are illustrations, not live model output.
 */

export const perklyPage = {
  headline: "Your attention. Your growth. Your choice.",
  lede: "Perkly is a browser companion for asking better questions, finding useful skills and learning beside the AI tools people already use. A proposed attention marketplace would let adult members join eligible sponsor-funded rewards only if they choose to.",
  statusNote:
    "Early access. The marketing site is public. The Chrome extension is not on the Web Store. On 30 December 2026 the production health check reported the database unavailable.",
  surfaces: [
    {
      name: "Improve",
      state: "Built, rule-based",
      line: "Turn a rough draft into a clearer prompt: context, objective, constraints and the output wanted. This currently runs in the browser, with nothing sent.",
    },
    {
      name: "Learn",
      state: "Library depends on the database",
      line: "Practical resources, terminology and professional learning. The public Learn page needs the database, which was unavailable when this page was verified.",
    },
    {
      name: "Discover",
      state: "Optional, not live commerce",
      line: "A labelled sponsored card, only when a member switches sponsorship on and a campaign is funded. Campaigns remain simulated until commercial gates close.",
    },
    {
      name: "Rewards",
      state: "Not payable yet",
      line: "A history of eligible rewards. Real payments and withdrawals stay off until provider, legal and owner gates are met.",
    },
  ],
  professions: [
    {
      name: "Student",
      next: "From reading more to remembering more.",
      draft: "Help me study for my exam.",
      improved:
        "I have a university microeconomics exam in ten days and can study two hours a day. Build a revision plan covering elasticity, market structures and game theory, weakest topic first. Use active recall rather than rereading. Give me a day-by-day table with one self-test question per session.",
    },
    {
      name: "Developer",
      next: "From making it work to knowing why it works.",
      draft: "Fix my API, it's slow.",
      improved:
        "I have a Node.js REST endpoint that returns a list of orders and takes about four seconds. Help me find why it is slow, starting with the database queries and anything that runs once per row. Do not suggest a rewrite or a new framework. Reply with the three most likely causes, how to confirm each one, and the smallest fix.",
    },
    {
      name: "Freelancer",
      next: "From taking any job to being chosen for the right one.",
      draft: "Write a proposal for a client.",
      improved:
        "I am a freelance web developer replying to a small bakery that wants an online ordering page. Write a short proposal that shows I understood their problem. Keep it under 200 words, in plain English, with one fixed price and a two-week timeline. End with a single clear next step.",
    },
    {
      name: "Designer",
      next: "From making it look right to explaining why it is right.",
      draft: "Give feedback on my landing page.",
      improved:
        "I am designing a landing page for a tutoring service, aimed at parents on mobile. Review the hierarchy, spacing and call to action. Judge it against contrast and tap-target accessibility basics, and ignore the brand colours. Return a prioritised list: what to fix first, why, and what to try.",
    },
    {
      name: "Chef",
      next: "From following the recipe to understanding the technique.",
      draft: "How do I make a good sauce?",
      improved:
        "I cook in a small restaurant kitchen and my pan sauces keep splitting. Explain how an emulsion works and why mine breaks. Assume a gas burner, butter and stock, and no specialist equipment. Give me a step-by-step method and three checks I can make while cooking.",
    },
    {
      name: "Mechanic",
      next: "From replacing the part to diagnosing the system.",
      draft: "Car makes a noise.",
      improved:
        "A 2015 petrol hatchback makes a rhythmic clicking from the front left when turning at low speed. Help me narrow down the cause. I have basic hand tools and a jack but no lift; treat anything safety-critical as a workshop job. List the likely causes in order, the check for each, and when to stop and see a specialist.",
    },
    {
      name: "Teacher",
      next: "From covering the syllabus to checking it landed.",
      draft: "Make a lesson plan.",
      improved:
        "I teach Grade 8 science to a mixed-ability class of 35, with one projector. Plan a 40-minute lesson introducing photosynthesis. Include one hands-on activity that needs no lab equipment and a way to check understanding. Format it as a timed table with a three-question exit ticket.",
    },
    {
      name: "Entrepreneur",
      next: "From having an idea to testing whether it sells.",
      draft: "Help me start a business.",
      improved:
        "I want to sell home-cooked frozen meals to office workers in Lahore, starting from my own kitchen. Help me test demand before I spend on equipment. I have PKR 50,000 and four weekends. Give me a four-week validation plan with one measurable goal per week and the result that would tell me to stop.",
    },
  ],
  allocation: [
    { share: "50%", who: "Member", note: "Proposed share of an eligible sponsor-funded amount." },
    { share: "40%", who: "Company", note: "Proposed company share, not a published price." },
    { share: "10%", who: "Operating reserve", note: "Held for reversals and operating cost." },
  ],
  privacy: [
    "The intended extension asks for the smallest permissions that can do the job.",
    "The member types or pastes text into Perkly. The companion does not read third-party conversations, cookies, passwords or prompt fields.",
    "Perkly does not detect that an AI is thinking, and it does not currently run on ChatGPT, Claude or other third-party AI sites.",
    "The current extension is limited to Perkly's own demonstration surface. Host access is Perkly's own site.",
    "Prompt improvement currently runs as rules in the browser. Nothing is sent.",
  ],
  engineering: [
    { name: "Browser extension", line: "WXT, Manifest V3, TypeScript, React, minimum permissions." },
    { name: "Financial ledger", line: "Integer money and a double-entry journal. Architecture in the repository, not a production-certified payments system." },
    { name: "Privacy-conscious design", line: "The member's draft stays in Perkly unless a later, consented feature says otherwise." },
    { name: "AI assistance", line: "Local rules first. Any later model would be optional, capped and off the money path." },
    { name: "Advertising rules", line: "Deterministic selection. Browser-reported visibility is not treated as proof of human attention." },
    { name: "Multi-role application", line: "Member, advertiser and admin shells over one modular monolith." },
  ],
} as const;
