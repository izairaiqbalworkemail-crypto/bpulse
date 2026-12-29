"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { brand } from "@/config/brand";
import { isSubmissionId } from "@/lib/intake/receipt";
import { resolveIntakeOutcome } from "@/lib/intake/outcome";
import { thankYouPath } from "@/lib/intake/thank-you";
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
        check:
          "Rehearse the release in staging, including the steps to restore the last working version.",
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
        check:
          "Measure the slowest screen on a phone with a full test account, then compare an empty one.",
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
        check:
          "Test a purchase, cancellation and refund in sandbox mode. Check access after each change.",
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

function Enquiry({ brief }: { brief: string }) {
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
    const payload = {
      type: "project-enquiry",
      source: "vibe-code-cleanup",
      name: String(data.get("name")).trim(),
      email: String(data.get("email")).trim(),
      website: data.get("website"),
      consent: data.has("consent"),
      workspaceConsent: data.has("workspace"),
      message: data.has("include") && brief ? note + "\n\nLaunch Check answers\n" + brief : note,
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
          <p className={s.label}>Enquire</p>
          <h2 id="enquiry-heading">What do you want to launch?</h2>
          <p className={s.lede}>
            Tell us what you’ve built and what’s next. An engineer will write back within one business
            day.
          </p>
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
            Your project
            <textarea
              rows={4}
              required
              name="message"
              maxLength={4000}
              placeholder="I built… and I’d like to launch by…"
              aria-describedby="private-note"
            />
          </label>
          <p id="private-note">Leave out passwords, keys and private customer data.</p>
          <input name="website" autoComplete="off" tabIndex={-1} hidden />
          {brief && (
            <label className={s.consent}>
              <input type="checkbox" name="include" />
              <span>
                Include my Launch Check answers (optional)<small>{brief}</small>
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
  const [answers, setAnswers] = useState<number[][]>([[], [], [], []]);
  const [done, setDone] = useState<string[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  const current = steps[step];
  const selected = answers.flatMap((options, i) => options.map((n) => steps[i].choices[n]));
  const brief = selected.map((item) => item.name).join(" · ");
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
    const next =
      step !== 2
        ? [index]
        : items.includes(index)
          ? items.filter((n) => n !== index)
          : index === unsure
            ? [index]
            : [...items.filter((n) => n !== unsure), index];
    setAnswers(answers.map((value, i) => (i === step ? next : value)));
  }
  return (
    <>
      <section className={s.band + " " + s.launch} id="launch-check" aria-labelledby="launch-title">
        <div className={"bp-shell " + s.split}>
          <div>
            <p className={s.label}>Launch Check</p>
            <h2 id="launch-title">What should you test first?</h2>
            <p className={s.lede}>
              Answer four questions for a checklist you can use today. It’s based on your answers alone.
              We haven’t inspected your app.
            </p>
            <p className={s.hint}>
              <Icon name="lock" size={16} />
              Runs in your browser. No email required.
            </p>
          </div>
          <noscript>
            Enable JavaScript for the interactive checklist, or{" "}
            <a href="#report">read the sample report</a>.
          </noscript>
          <div className={s.quiz} data-cleanup-js="">
            <div className={s.steps}>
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
                <p>{step === 2 ? "Select all that apply." : "Choose one."}</p>
                <div className={s.choices} role="group" aria-labelledby="question" key={step}>
                  {current.choices.map(({ name }, index) => (
                    <label key={name}>
                      <input
                        type={step === 2 ? "checkbox" : "radio"}
                        name="answer"
                        checked={answers[step].includes(index)}
                        onChange={() => choose(index)}
                      />
                      {name}
                    </label>
                  ))}
                </div>
              </>
            ) : (
              <>
                <p>{brief}</p>
                <ol className={s.checklist}>
                  {checklist.map((item) => (
                    <li key={item}>
                      <label>
                        <input
                          type="checkbox"
                          checked={done.includes(item)}
                          onChange={(e) =>
                            setDone(
                              e.target.checked ? [...done, item] : done.filter((value) => value !== item)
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
                      ].join("\n\n")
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
      <Enquiry brief={current ? "" : brief} />
    </>
  );
}
