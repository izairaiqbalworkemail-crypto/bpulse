"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { brand } from "@/config/brand";
import { isSubmissionId } from "@/lib/intake/receipt";
import { resolveIntakeOutcome } from "@/lib/intake/outcome";
import { thankYouPath } from "@/lib/intake/thank-you";
import { cleanupPackages, cleanupPrice, type CleanupPackage } from "@/content/cleanup";
import { budgets, recommendCleanup, validCleanupLink } from "@/lib/intake/cleanup";
import { Logo } from "@/components/Logo";
import { ToolMark } from "@/components/pulse/cleanup/ToolRail";
import { tools } from "./data";
import { Icon } from "@/components/pulse/cleanup/Icon";
import s from "./campaign.module.css";

const steps = [
  { title: "What did you build with?", choices: tools },
  {
    title: "Where’s the product today?",
    choices: [
      {
        name: "Working prototype",
        check:
          "Walk through the core task with a new account. Record the first place you have to explain what to do.",
      },
      {
        name: "Private beta",
        check:
          "Ask a tester to invite a teammate and finish the core task without your help. Record where they stop.",
      },
      {
        name: "Already live",
        check:
          "Rehearse a restore using a separate environment before changing anything customers depend on.",
      },
      {
        name: "Preparing to launch",
        check: "Rehearse the release in staging, including the steps to restore the last working version.",
      },
    ],
  },
  {
    title: "What needs attention?",
    choices: [
      {
        name: "Access and privacy",
        check: "Use two test accounts to check that files and exports stay private to their owners.",
      },
      {
        name: "Checkout or billing",
        check: "Use a test payment and repeat its confirmation. Check for a single order and receipt.",
      },
      {
        name: "Slow screens",
        check: "Measure the slowest screen on a phone with a full test account, then compare an empty one.",
      },
      {
        name: "Bugs after changes",
        check: "Turn the last bug into a repeatable check. Run it before and after the next change.",
      },
      {
        name: "Getting it online",
        check: "Write down how to publish a build and who can roll it back if the health check fails.",
      },
      {
        name: "Unnecessary code",
        check:
          "List suspected duplicates. Check real callers, flags and scheduled jobs before removing one copy.",
      },
      {
        name: "AI responses",
        check: "Try a missing or malformed AI response and confirm the user can finish the task manually.",
      },
      {
        name: "Unsure what to test",
        check:
          "List your three most important user actions. Try each with an empty account and a returning one.",
      },
    ],
  },
  {
    title: "What’s your next goal?",
    choices: [
      {
        name: "Invite first users",
        check: "Send a test invite and verify sign-up, password recovery and the first saved action.",
      },
      {
        name: "Start charging",
        check: "Test a purchase, cancellation and refund in sandbox mode. Check access after each change.",
      },
      {
        name: "Launch publicly",
        check: "Name a release owner, choose a stop condition and test who gets notified of a failure.",
      },
      {
        name: "Hand off to a team",
        check: "Ask a teammate to run the app, tests and release process from the written instructions.",
      },
    ],
  },
];

const packageIds = Object.keys(cleanupPackages) as CleanupPackage[];

function Packages({ onSelect }: { onSelect: (id: CleanupPackage) => void }) {
  return (
    <section className={s.band + " " + s.cloud} id="packages" aria-labelledby="pricing-heading">
      <div className="bp-shell">
        <div className={s.heading}>
          <h2 id="pricing-heading">
            Pricing <em>in USD</em>
          </h2>
          <p>
            Pick a service to include it in your enquiry. We’ll confirm the work and price in writing before
            you commit.
          </p>
        </div>
        <div className={s.prices} data-studio-object="">
          {packageIds.map((id) => (
            <a key={id} href="#enquiry" onClick={() => onSelect(id)}>
              <h3>{cleanupPackages[id].name}</h3>
              <p>{cleanupPackages[id].body}</p>
              <strong><span>{cleanupPrice(id)}</span></strong>
              <Icon name="arrow" />
            </a>
          ))}
        </div>
        <Link className={s.link} href="/pricing">
          Compare other studio services <Icon name="arrow" />
        </Link>
      </div>
    </section>
  );
}

const labels = {
  product: "App name or description",
  stack: "Languages and frameworks",
  working: "What currently works?",
  customers: "Are real customers using it?",
  problem: "Where does it go wrong?",
  timeline: "When would you like to launch?",
  budget: "Budget in USD",
  outcome: "What should happen instead?",
};
type Details = Record<keyof typeof labels, string> & { budget: keyof typeof budgets | "" };
const emptyDetails: Details = {
  product: "",
  stack: "",
  working: "",
  customers: "",
  problem: "",
  timeline: "",
  budget: "",
  outcome: "",
};
const fieldsByStep: (keyof Details)[][] = [
  ["product", "stack"],
  ["working", "customers"],
  ["problem"],
  ["timeline", "budget", "outcome"],
];

type Assessment = {
  brief: string;
  state: string;
  budget: string;
  timeline: string;
  recommended: string;
};

function Enquiry({
  assessment,
  interest,
  onChange,
}: {
  assessment?: Assessment;
  interest: CleanupPackage | "";
  onChange: (id: CleanupPackage | "") => void;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const attempt = useRef<{ body: string; id: string } | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const note = String(data.get("message")).trim();
    if (!note) {
      setError("Tell us a little about the product first.");
      return;
    }
    const link = String(data.get("link")).trim();
    const codeLocation = String(data.get("codeLocation")).trim();
    if (!validCleanupLink(link) || !validCleanupLink(codeLocation)) {
      setError("Use a full http or https link without credentials, query parameters or a fragment.");
      return;
    }
    const shared = data.has("include") ? assessment : undefined;
    const payload = {
      type: "project-enquiry",
      source: "vibe-code-cleanup",
      name: String(data.get("name")).trim(),
      email: String(data.get("email")).trim(),
      website: data.get("website"),
      consent: data.has("consent"),
      workspaceConsent: data.has("workspace"),
      ...(link && { link }),
      ...(codeLocation && { codeLocation }),
      ...(interest && { goal: cleanupPackages[interest].name }),
      ...(shared && {
        state: shared.state,
        budget: shared.budget,
        timeline: shared.timeline,
        recommended: shared.recommended,
      }),
      message: shared ? note + "\n\nLaunch Check answers\n" + shared.brief : note,
    };
    setError("");
    setPending(true);
    try {
      const body = JSON.stringify(payload);
      if (attempt.current?.body !== body) attempt.current = { body, id: crypto.randomUUID() };
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, requestId: attempt.current.id }),
      });
      if (response.status === 429) {
        setError("Please wait a minute before trying again.");
        setPending(false);
        return;
      }
      const result = await response.json();
      if (
        !response.ok ||
        result?.ok !== true ||
        !isSubmissionId(result.id) ||
        typeof result.emailed !== "boolean" ||
        !resolveIntakeOutcome(result).ok
      ) {
        throw new Error("Missing confirmation");
      }
      router.push(thankYouPath(result.id));
    } catch {
      setError("We couldn’t confirm your enquiry. Your note is still here. Retry or email the studio.");
      setPending(false);
    }
  }

  return (
    <section className={s.band + " " + s.contact} id="enquiry" aria-labelledby="enquiry-heading">
      <div className={"bp-shell " + s.split}>
        <div>
          <h2 id="enquiry-heading">
            Get a free review.
          </h2>
          <p className={s.lede}>
            A few lines about what you tried and what went wrong are enough. An engineer will write back
            within one business day.
          </p>
          <div className={s.envelope} data-studio-object="" aria-hidden="true">
            <div className={s.letter}>
              <Logo /> <b>bpulse</b><span>{interest ? cleanupPackages[interest].name : "Code review"}</span>
              <i/>
            </div>
            <div className={s.pocket}>
              <Logo />
            </div>
          </div>
          <a className={s.link} href={"mailto:" + brand.contact.email}>
            {brand.contact.email} <Icon name="open" />
          </a>
        </div>
        <noscript>Use the email link to send a brief directly to the studio.</noscript>
        <form
          data-cleanup-js=""
          onSubmit={submit}
          method="post"
          action="/api/contact"
          className={s.form}
          aria-busy={pending}
        >
          <div>
            <label>
              Name <span>(optional)</span>
              <input autoComplete="name" name="name" maxLength={140} />
            </label>
            <label>
              Email
              <input autoComplete="email" name="email" type="email" required maxLength={254} />
            </label>
          </div>
          <label>
            Interested in <span>(optional)</span>
            <select value={interest} onChange={(e) => onChange(e.target.value as CleanupPackage | "")}>
              <option value="">Help me decide</option>
              {packageIds.map((id) => (
                <option key={id} value={id}>
                  {cleanupPackages[id].name}
                </option>
              ))}
            </select>
          </label>
          {interest && (
            <p className={s.selectedPrice} aria-live="polite">
              {cleanupPrice(interest)} · Scope confirmed after review
            </p>
          )}
          <label>
            Your project
            <textarea
              rows={4}
              required
              name="message"
              maxLength={4000}
              placeholder="After I apply a discount, the receipt shows the wrong total."
              aria-describedby="private-note"
            />
          </label>
          <p id="private-note">Leave out passwords, keys and private customer data.</p>
          <input name="website" autoComplete="off" tabIndex={-1} hidden />
          <div className={s.urls}>
            <label>
              Public app URL <span>(optional)</span>
              <input
                type="url"
                name="link"
                maxLength={500}
                placeholder="https://"
                aria-describedby="link-note"
              />
            </label>
            <label>
              Repository URL <span>(optional)</span>
              <input
                type="url"
                name="codeLocation"
                maxLength={500}
                placeholder="https://"
                aria-describedby="link-note"
              />
            </label>
          </div>
          <p id="link-note">
            Use public links only. Leave out access tokens. We’ll ask before opening your repository.
          </p>
          {assessment && (
            <label className={s.consent}>
              <input type="checkbox" name="include" />
              <span>
                Include my Launch Check answers and recommendation (optional)
                <small>{assessment.brief}</small>
              </span>
            </label>
          )}
          <label className={s.consent}>
            <input type="checkbox" name="consent" required />
            <span>
              I agree to bpulse storing my enquiry and replying by email.{" "}
              <Link href="/legal/data" target="_blank" rel="noopener">
                Data handling<span className="bp-sr"> (opens in a new tab)</span>
              </Link>
            </span>
          </label>
          <label className={s.consent}>
            <input type="checkbox" name="workspace" />
            <span>
              Give me access to a client workspace for this enquiry. <b>Optional</b>
            </span>
          </label>
          {error && <p role="alert">{error}</p>}
          <button disabled={pending} className="bp-btn bp-btn-pulse" type="submit">
            {pending ? "Sending…" : "Send enquiry"}
            <Icon name="arrow" />
          </button>
        </form>
      </div>
    </section>
  );
}

export function LaunchFlow({ children }: { children: ReactNode }) {
  const [step, setStep] = useState(0);
  // Let the stationery settle once on arrival. Static layouts stay visible
  // during hydration, in text-only views and with reduced motion.
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(entries => {
      for (const {target,isIntersecting} of entries) {
        if (!isIntersecting) continue;
        target.setAttribute("data-in-view", "");
        observer.unobserve(target);
      }
    }, {rootMargin: "0px 0px -12% 0px"});
    document.querySelectorAll("[data-studio-object]").forEach(node=>observer.observe(node));
    return ()=>observer.disconnect();
  },[]);
  const [details, setDetails] = useState(emptyDetails);
  const [interest, setInterest] = useState<CleanupPackage | "">("");
  const [answers, setAnswers] = useState<number[][]>([[], [], [], []]);
  const [done, setDone] = useState<string[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  const current = steps[step];
  const selected = answers.flatMap((options, i) => options.map((n) => steps[i].choices[n]));
  const stage = steps[1].choices[answers[1][0]]?.name ?? "";
  const issues = answers[2].map((index) => steps[2].choices[index].name);
  const multiple = step === 0 || step === 2;
  const suggestion = recommendCleanup({
    budget: details.budget,
    live: stage === "Already live",
    payingOrActive: details.customers === "Yes",
    sensitive: issues.includes("Access and privacy") || issues.includes("Checkout or billing"),
    unsure: issues.includes("Unsure what to test"),
    definedRepair: issues.length === 1 && Boolean(details.problem.trim()),
  });
  const recommended = cleanupPackages[suggestion.id].name;
  const budget = details.budget ? budgets[details.budget] : "";
  const summary = selected.map((item) => item.name).join(" · ");
  const brief = [
    summary,
    ...fieldsByStep.flat().map((field) => {
      const value = field === "budget" ? budget : details[field].trim();
      return value ? labels[field] + " " + value : "";
    }),
    "Suggested starting point — " + recommended + " · " + cleanupPrice(suggestion.id),
  ]
    .filter(Boolean)
    .join("\n");
  const checklist = selected.map((item) => item.check);
  function move(next: number) {
    setStep(next);
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      const bounds = heading.current?.getBoundingClientRect();
      if (bounds && (bounds.top < 100 || bounds.bottom > window.innerHeight - 220)) {
        heading.current?.scrollIntoView({ block: "start" });
      }
    });
  }
  function choose(index: number) {
    const items = answers[step];
    const unsure = steps[2].choices.length - 1;
    const next = !multiple
      ? [index]
      : items.includes(index)
        ? items.filter((n) => n !== index)
        : step === 2 && index === unsure
          ? [index]
          : [...items.filter((n) => step !== 2 || n !== unsure), index];
    setAnswers(answers.map((value, i) => (i === step ? next : value)));
  }
  return (
    <>
      <section className={s.band + " " + s.launch} id="launch-check" aria-labelledby="launch-title">
        <div className={"bp-shell " + s.split}>
          <div>
            <h2 id="launch-title">
              {current ? (
                <>
                  Build a launch checklist
                </>
              ) : (
                <>
                  Before you launch
                </>
              )}
            </h2>
            <p className={s.lede}>
              {current
                ? "Tell us how you built your app and what you’re about to ship. You’ll get a short list of things to try before you let customers in."
                : "Tick off each test as you go. Save a copy before you leave this page."}
            </p>
            <p className={s.hint}>
              <Icon name="lock" size={16} />
              Four questions. No sign-up or code upload.
            </p>
            <a className={s.skip} href="#enquiry">
              Ask an engineer instead
            </a>
          </div>
          <noscript>
            Enable JavaScript for the interactive checklist, or <a href="#report">read the sample report</a>.
          </noscript>
          <div className={s.quiz} data-cleanup-js="" data-studio-object="">
            <div className={s.binding} aria-hidden="true">
              {Array.from({length:14}, (_,i)=><i key={i}/>)}
            </div>
            <div className={s.steps} key={step}>
              {current ? `Step 0${step + 1} / 04` : "Your Launch Check"}
              <div aria-hidden="true">
                {steps.map((item, i) => (
                  <i key={item.title} data-on={i <= step} />
                ))}
              </div>
            </div>
            <h3 ref={heading} id="question" tabIndex={-1}>
              {current?.title ?? "Your launch checklist"}
            </h3>
            {current ? (
              <>
                <p>{multiple ? "Select all that apply." : "Choose one."}</p>
                <div
                  className={step === 0 ? s.toolChoices : s.choices}
                  role="group"
                  aria-labelledby="question"
                  key={step}
                >
                  {current.choices.map(({ name }, index) => (
                    <label key={name}>
                      <input
                        type={multiple ? "checkbox" : "radio"}
                        name="answer"
                        checked={answers[step].includes(index)}
                        onChange={() => choose(index)}
                      />
                      {step === 0 && <ToolMark src={tools[index].src} size={21} />}
                      {name}
                    </label>
                  ))}
                </div>
                <div className={s.fields}>
                  {fieldsByStep[step].map((field) => (
                    <label key={field}>
                      {labels[field]} <span>(optional)</span>
                      {field === "customers" || field === "budget" ? (
                        <select
                          name={field}
                          value={details[field]}
                          onChange={(e) => setDetails({ ...details, [field]: e.target.value })}
                        >
                          <option value="">Unsure</option>
                          {field === "customers"
                            ? ["Yes", "No"].map((v) => <option key={v}>{v}</option>)
                            : Object.entries(budgets).map(([id, title]) => (
                                <option key={id} value={id}>
                                  {title}
                                </option>
                              ))}
                        </select>
                      ) : (
                        <input
                          name={field}
                          value={details[field]}
                          maxLength={field === "timeline" ? 80 : 300}
                          onChange={(e) => setDetails({ ...details, [field]: e.target.value })}
                        />
                      )}
                    </label>
                  ))}
                </div>
              </>
            ) : (
              <>
                <p>{summary}</p>
                <div className={s.suggestion}>
                  <strong>
                    Suggested start · {recommended} · {cleanupPrice(suggestion.id)}
                  </strong>
                  <p>{suggestion.reason}</p>
                  <a className={s.link} href="#packages">
                    Compare cleanup options <Icon name="arrow" size={16} />
                  </a>
                </div>
                <ol className={s.checklist}>
                  {checklist.map((item) => (
                    <li key={item}>
                      <label>
                        <input
                          type="checkbox"
                          checked={done.includes(item)}
                          onChange={(e) =>
                            setDone(
                              e.target.checked ? [...done, item] : done.filter((value) => value !== item),
                            )
                          }
                        />
                        {item}
                      </label>
                    </li>
                  ))}
                </ol>
                <a
                  className={s.link}
                  download="bpulse-launch-check.txt"
                  href={
                    "data:text/plain;charset=utf-8," +
                    encodeURIComponent(
                      [
                        "Launch Check · based on your answers",
                        brief,
                        ...checklist.map((item) => (done.includes(item) ? "[x] " : "[ ] ") + item),
                      ].join("\n\n"),
                    )
                  }
                >
                  <Icon name="download" size={16} />
                  Save checklist
                </a>
              </>
            )}
            <div className={s.quizFoot}>
              {step > 0 && (
                <button type="button" className={s.link} onClick={() => move(step - 1)}>
                  <Icon name="back" size={17} />
                  Back
                </button>
              )}
              {current ? (
                <button
                  type="button"
                  className="bp-btn bp-btn-pulse"
                  disabled={!answers[step].length}
                  onClick={() => move(step + 1)}
                >
                  {step === 3 ? "See checklist" : "Continue"}
                  <Icon name="arrow" />
                </button>
              ) : (
                <a href="#enquiry" className="bp-btn bp-btn-pulse">
                  Ask an engineer <Icon name="arrow" />
                </a>
              )}
            </div>
          </div>
        </div>
      </section>
      {children}
      <Packages onSelect={setInterest} />
      <Enquiry
        assessment={
          current
            ? undefined
            : { brief, state: stage, budget, timeline: details.timeline.trim(), recommended }
        }
        interest={interest}
        onChange={setInterest}
      />
    </>
  );
}
