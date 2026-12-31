import type { Guide } from "./guides";

// Editorial guides are credited to the studio, without assigning a personal byline.
export const studioGuides: Guide[] = [
  {
    slug: "build-or-buy-software",
    title: "Build or buy software? A three-year cost comparison",
    h1: "Should you build it or buy it?",
    description:
      "Compare three years of software costs, including setup, support, seats and switching. Use a worked example and take the questions to your next vendor demo.",
    intro:
      "The subscription looks cheap until the seasonal team needs accounts. The build looks cheap until somebody has to run it. Put both on the same calendar.",
    authorId: null,
    published: "2026-12-31",
    updated: "2026-12-31",
    related: {
      label: "Run the build vs buy calculator",
      href: "/tools/build-vs-buy",
    },
    takeaways: [
      "Try the hardest real task in a product you can already buy.",
      "Count people who need a paid seat, including occasional users.",
      "Put a date and a cost against leaving either product.",
    ],
    sections: [
      {
        heading: "Give the vendor an awkward job",
        paragraphs: [
          "Imagine you run repairs for a chain of shops. Most bookings follow the same path. A customer picks a slot, a technician takes the job and an invoice goes out. Every scheduling product you have seen can do that.",
          "Then a technician calls in sick. One of their bookings has two parts, a deposit and a promise to finish today. Can the dispatcher move half the job to a different shop, keep the deposit attached and send a single update? Bring a made-up order to the demo. Let your dispatcher drive.",
          "If that exception happens twice a year, a clear manual step may be enough. If it happens every afternoon, time the workaround. You have just found a useful input for the buying decision.",
        ],
      },
      {
        heading: "Put both options on one calendar",
        paragraphs: [
          "Ask for the price of the plan that actually passed the test. Write down the minimum number of seats, who counts as a user, the renewal date and which features cost extra. Include the work to clean up the old records and train the first shift.",
          "For a build, ask who takes the call when the booking screen stops loading. Give that work a monthly allowance, alongside hosting, updates and changes to connected systems. Someone on payroll still has a cost. List their time even if you keep it separate from invoices.",
          "Use a horizon you can defend. Three years is an example here. If the shops are committed to a new accounting system in eighteen months, run the comparison to that date too.",
        ],
      },
      {
        heading: "Find the assumption that changes the answer",
        paragraphs: [
          "Suppose setup costs $3,000 and each active seat costs $45 a month. At 20 seats, buying comes to $35,400 over 36 months. A $24,000 build with a $500 monthly running cost comes to $42,000. Both figures use flat prices in US dollars.",
          "Now try 30 seats for the full period. The subscription route reaches $51,600. The build stays at $42,000 only if the extra users add no infrastructure or support cost. Ask the engineer when that stops being true.",
          "In this simple model buying crosses the build cost at 25 whole seats. If five temporary workers only need summer access, ask whether seats can be removed for the winter. The answer to that small question can settle the meeting.",
        ],
      },
      {
        heading: "Try leaving before you join",
        paragraphs: [
          "Create a few sample bookings with attachments, comments and a refund. Export them. Have somebody else open the files and explain how a refund connects to its original booking. A spreadsheet full of totals can look complete while the links you need are missing.",
          "Repeat the test for custom work. Could another engineer run the software and restore the sample data using accounts your company controls? Price the time it takes to fill any gaps. Include the period when the old and new systems must run together.",
        ],
      },
      {
        heading: "Keep a third option in the room",
        paragraphs: [
          "Maybe the scheduling product handles the ordinary work well and exposes the operations you need through an API. Try a small custom screen for moving those split bookings. Check that it respects the same permissions and leaves a history the dispatcher can read.",
          "Write down what you chose, the evidence you saw, and one condition that would reopen the decision. A change in the number of shops or the vendor’s API terms is a more useful prompt than another annual debate about owning software.",
        ],
      },
    ],
    faq: [
      {
        question: "What if the two totals are close?",
        answer:
          "Run a short trial with the people who do the work. Measure time lost on exceptions and test the export. Small changes to those assumptions can outweigh a narrow price difference.",
      },
      {
        question: "Should we count internal engineering time?",
        answer:
          "Yes. Record hours and the work those hours would displace. Keep internal time separate from cash costs if your budget tracks the two differently.",
      },
      {
        question: "Can we buy now and build later?",
        answer:
          "Yes, if you can retrieve the records and have permission to reuse them. Test a sample export, check notice periods and leave time for both systems to run together.",
      },
    ],
  },
  {
    slug: "software-launch-checklist",
    title: "A software launch checklist for the first hour",
    h1: "Your first hour after launch",
    description:
      "Plan a small release, measure what happens to real tasks and rehearse a rollback. A practical launch checklist with a worked booking example.",
    intro:
      "The booking page loads. The customer sees a confirmation. The desk has no record of the booking. Which of your launch checks would catch that?",
    authorId: null,
    published: "2026-12-31",
    updated: "2026-12-31",
    related: { label: "See support after launch", href: "/second-chair" },
    takeaways: [
      "Define success at the point where the next person can use the result.",
      "Compare the new version with the old one during the same period.",
      "Practise stopping the release and reconciling work already accepted.",
    ],
    sections: [
      {
        heading: "Follow one booking all the way through",
        paragraphs: [
          "Start at the desk. A receptionist needs the right name, time and location on the schedule. A confirmation on the customer’s phone tells you only that the screen reached its final step. Test what happens when somebody tries to use that appointment.",
          "Before launch, make a booking in a test environment with messages routed to a test inbox. Move it once, cancel it once and check both sides. Keep the booking reference and the expected sequence of events. That small script is your first check on release day.",
          "Name one person to watch the desk, one to watch the software and one who can stop the release. In a small team a person can cover two roles. Write their names where support can see them.",
        ],
      },
      {
        heading: "Decide what will make you pause",
        paragraphs: [
          "Count attempts, completed bookings and bookings visible to staff within the promised time. Use a stable booking identifier to avoid counting a refresh twice. Separate a customer who chooses to leave from an accepted booking that never reaches the desk.",
          "Agree on the serious exceptions in advance. In this example a single confirmed booking missing from the schedule after the allowed delay is enough to pause expansion. A small change in completion rate needs more context. A quiet hour may produce too few bookings to tell you much.",
          "Write the action next to each condition. An alert without an owner can leave five people staring at the same chart while the rollout continues.",
        ],
      },
      {
        heading: "Start with a small group",
        paragraphs: [
          "Where the system allows it, let one group use the new version while a comparable group stays on the old one. Keep each customer on the same version through the entire booking. Record the version alongside the result so support can tell which path a report came from.",
          "Compare like with like. A shop that only handles walk-ins is a poor comparison for a branch taking online reservations. Check the time window, mix of devices and type of booking before you draw a conclusion.",
          "If you cannot split traffic, invite a few willing staff members to exercise the live path in a controlled window. Clearly mark any test entries and keep them out of customer communications and sales totals.",
        ],
      },
      {
        heading: "Rehearse the way back",
        paragraphs: [
          "Switch the feature off in a rehearsal. Try to open a booking created by the new version using the old screen. If the old screen cannot read it, a switch alone will leave support with a second incident.",
          "Keep a list of work accepted during the change. Decide how to match a delayed confirmation to the original request. Before anyone retries a batch of messages, confirm that a second attempt cannot create a second booking or charge.",
          "A code rollback cannot call back an email. Write a separate recovery step for customer messages, records already changed and any manual corrections the desk needs to make.",
        ],
      },
      {
        heading: "Hand over the next hour",
        paragraphs: [
          "At the end of the window, record which version is serving which group, how many attempts you observed and which exceptions remain open. Include a link to the evidence and the next time someone will check it.",
          "If there were only three attempts, say so. Keep the group small until you see the busiest part of the day. When you expand, repeat the same checks. Give the next shift a way to reach the person who can stop the rollout.",
        ],
      },
    ],
    faq: [
      {
        question: "How much traffic should see a release first?",
        answer:
          "Choose a group small enough to help individually and large enough to exercise the changed workflow. If the volume is low, allow a longer observation window.",
      },
      {
        question: "What if we cannot roll back a database change?",
        answer:
          "Rehearse a compatible transition or a forward repair on test data before launch. Decide how to pause writes and verify records if the change fails.",
      },
      {
        question: "When can the launch team sign off?",
        answer:
          "After the agreed checks pass, someone accepts each open issue and the next shift knows what to watch. Schedule a later check for delayed work such as invoices.",
      },
    ],
  },
];
