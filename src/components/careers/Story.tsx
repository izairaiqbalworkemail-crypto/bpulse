import Link from "next/link";
import { Fragment } from "react";
import Image from "next/image";
import { products, releaseLabel } from "@/content/products";
import { crewGates } from "@/content/process";
import { getSpecialist, affiliationOf } from "@/content/specialists";
import { diagnosticRubric } from "@/lib/careers/store";
import s from "./talent.module.css";

import type { Role } from "@/lib/careers/roles";
import { rolePath } from "@/lib/careers/roles";
import { Apply } from "./Apply";

export function Invitation({
  role,
  detail = false,
}: {
  role: Role;
  detail?: boolean;
}) {
  return (
    <section id="apply" className={s.apply}>
      <div className={s.wrap}>
        <div className={s.invite}>
          <div className={s.imprint}>Application</div>
          <h2>{role.title}</h2>
          <p>
            Tell us about something you’ve built. A link is welcome if the work
            is public.
          </p>
          {!detail && (
            <a className={s.text} href={rolePath(role)}>
              Read the job description ↗
            </a>
          )}
        </div>
        <Apply id={role.id} title={role.title} />
      </div>
    </section>
  );
}

const productNotes: Record<string, string> = {
  relay: "Who gets the last word when AI writes a reply?",
  kept: "Can a client see what’s stuck without calling a meeting?",
  clipdesk: "Which sources support a creator’s next video idea?",
  perkly: "How much attention should a browser extension ask for?",
};

export function Work() {
  return (
    <section id="work" className={s.work}>
      <div className={s.wrap}>
        <div className={s.inline}>
          <h2 className={s.imprint}>Our products</h2>
          <Link prefetch={false} href="/work" className={s.text}>
            All engineering studies ↗
          </Link>
        </div>
        <fieldset className={s.editions} aria-label="Explore products">
          {products.map((p, i) => {
            const view =
              p.slug === "clipdesk"
                ? p.views.at(-1)!
                : p.slug === "perkly"
                  ? p.views.find((v) => v.src.includes("extension")) ||
                    p.views[0]
                  : p.views[0];
            return (
              <Fragment key={p.slug}>
                <label className={s.tab}>
                  <input
                    type="radio"
                    name="product"
                    value={p.slug}
                    defaultChecked={i === 0}
                  />
                  {p.name}
                </label>
                <article className={s.plate} data-product={p.slug}>
                  <div className={s.proof}>
                    <a
                      href={"/products/" + p.slug}
                      aria-label={"Explore " + p.name}
                    >
                      <Image
                        src={view.src}
                        width={1200}
                        height={800}
                        sizes="(max-width: 820px) 82vw, 46vw"
                        alt={view.alt}
                      />
                      <Image
                        src={p.mobile.src}
                        width={390}
                        height={844}
                        sizes="(max-width:820px) 24vw,14vw"
                        alt={p.mobile.alt}
                      />
                    </a>
                  </div>
                  <div>
                    <small>
                      {p.category} / {releaseLabel[p.release]}
                    </small>
                    <h3>{productNotes[p.slug] || p.purpose}</h3>
                    <p>{p.spotlight.summary}</p>
                    <div className={s.actions}>
                      <a className={s.text} href={"/work/" + p.slug}>
                        Engineering study ↗
                      </a>
                      <a className={s.text} href={"/products/" + p.slug}>
                        Inside {p.name} ↗
                      </a>
                    </div>
                  </div>
                </article>
              </Fragment>
            );
          })}
        </fieldset>
      </div>
    </section>
  );
}

export function Culture() {
  return (
    <>
      <section id="culture" className={s.culture}>
        <div className={s.wrap}>
          <div className={s.inline}>
            <h2 className={s.imprint}>Engineering culture</h2>
            <Link prefetch={false} href="/how-it-works" className={s.text}>
              Our working process ↗
            </Link>
          </div>
          <h3>
            A parcel is already in transit. A pickup notification arrives late.{" "}
            <em>What should the customer see?</em>
          </h3>
          <div className={s.study}>
            <div>
              <small>From the OLX Mall engineering study</small>
              <details>
                <summary>See the decision</summary>
                <p>
                  Keep the parcel in transit. Save the late pickup event for
                  review so the operations team can reconstruct what happened.
                </p>
                <Link prefetch={false} href="/work/olx-mall" className={s.text}>
                  Follow the event through the API ↗
                </Link>
              </details>
            </div>
            <div>
              <p>
                We start by writing down what could go wrong. The engineer who
                scopes a change follows it through release and leaves a test the
                next person can run.
              </p>
              <p>
                That’s one way to grow here. Reproduce a failure, take
                responsibility for the fix, then teach a teammate how to catch
                the next one.
              </p>
              <p>
                Curious about AI? Change a sentence in a brief and see which
                claims still hold up in{" "}
                <Link prefetch={false} href="/lab" className={s.text}>
                  our proof lab
                </Link>
                .
              </p>
            </div>
          </div>
        </div>
      </section>
      <section id="team" className={s.people}>
        <div className={s.wrap}>
          <div className={s.inline}>
            <h2>Studio &amp; network</h2>
            <Link prefetch={false} className={s.text} href="/team">
              All profiles ↗
            </Link>
          </div>
          <div className={s.directory}>
            {["aneeb", "fizza", "hamza", "madiha"].map((id, i) => {
              const p = getSpecialist(id);
              return (
                <details name="profiles" key={id} open={i === 0}>
                  <summary>
                    {p.name}
                    <small>{affiliationOf(p)}</small>
                  </summary>
                  <div className={s.portrait}>
                    {p.photo && (
                      <Image
                        src={p.photo}
                        alt={p.name}
                        fill
                        sizes="(max-width:760px) 75vw, 34vw"
                      />
                    )}
                  </div>
                  <h3>{p.role}</h3>
                  <p>{p.bio}</p>
                  <a className={s.text} href={"/team/" + id}>
                    View profile ↗
                  </a>
                </details>
              );
            })}
          </div>
          <div className={s.disciplines}>
            <p>
              On a client project, business development brings in the question.
              Product operations defines the handover. Designers and engineers
              work through the interaction, QA tests the awkward cases and
              marketing helps people find the release.
            </p>
            <div className={s.links}>
              <Link prefetch={false} href="/about">
                About us ↗
              </Link>
              <Link prefetch={false} href="/services">
                Services ↗
              </Link>
              <Link prefetch={false} href="/products">
                Products ↗
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
const steps = [
  [
    "Application",
    "Send your name, email and a short introduction. A link to your work is optional. Your private application page shows what comes next.",
  ],
  [
    "Written diagnostic",
    "Once invited, open a sample repository and logs to start your 48 hours. Write a condition report with three to five findings, evidence, an estimate and the limits of what you know. A reviewer reads it before the interview stage.",
  ],
  [
    "Technical interview",
    "Work through a problem with a senior engineer for about 90 minutes. Explain what you’d check first and why. Everyone uses the same rubric. The next step is a paid sample.",
  ],
  [
    "Paid work sample",
    "Agree the fee and scope first. Deliver a small piece of real engineering work from a sanitized brief. We pay you for the submitted sample whatever the hiring decision.",
  ],
  [
    "Independent blind review",
    "Two peers review the sample independently. Both must agree before you move forward. There’s nothing else to prepare while they read it.",
  ],
  [
    "90 days of supervised work",
    "This is client work under a separate agreement. Confirm compensation, working status, scope and review workload in writing before starting. A senior engineer supervises the work for 90 days before you can take a client-facing role.",
  ],
];

export function Process() {
  return (
    <section id="process" className={s.process}>
      <div className={s.wrap}>
        <div className={s.guide}>
          <h2>How we hire</h2>
          <p>
            There’s no recruitment fee. We pay for the work sample even if you
            don’t join.
          </p>
          <p>
            For accommodations or a different assessment format, contact{" "}
            <a className={s.text} href="mailto:hr@bpulse.dev">
              hr@bpulse.dev
            </a>{" "}
            before opening a timed brief.
          </p>
          <Link prefetch={false} href="/standard" className={s.text}>
            Read the full standard ↗
          </Link>
        </div>
        <div className={s.gates}>
          {steps.map(([label, copy], i) => (
            <details key={label}>
              <summary>
                <small>
                  {i === 0 ? "Start" : "Gate " + Number(crewGates[i - 1].n)}
                </small>
                <span>
                  {label}
                  {i === 5 && <small>Separate work agreement</small>}
                </span>
              </summary>
              <p>{copy}</p>
              {i === 1 && (
                <p>
                  Review criteria include{" "}
                  {diagnosticRubric
                    .map((r) => r.label.toLowerCase())
                    .join(", ")}
                  .
                </p>
              )}
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
