"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

import { SubmissionSuccess } from "@/components/intake/SubmissionSuccess";
import { trackAdsConversion } from "@/lib/analytics/google";
import s from "./thank-you.module.css";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type State = "checking" | "first" | "first-unconfigured" | "repeat" | "none";

/**
 * The claim is what makes the conversion single-use: the page can be
 * refreshed or opened again, but only the first claim for a real submission
 * returns `first: true`.
 */
export function ThankYou({ id }: { id?: string }) {
  const valid = Boolean(id && UUID.test(id));
  const [state, setState] = useState<State>(valid ? "checking" : "none");
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    if (!valid || !id) return;

    void (async () => {
      try {
        const response = await fetch("/api/conversion/claim", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ id }),
        });
        const data = (await response.json().catch(() => null)) as {
          ok?: boolean;
          first?: boolean;
        } | null;

        if (!response.ok || !data?.ok) {
          setState("none");
          return;
        }
        if (!data.first) {
          setState("repeat");
          return;
        }
        setState(trackAdsConversion() ? "first" : "first-unconfigured");
      } catch {
        setState("none");
      }
    })();
  }, [id, valid]);

  return (
    <div className={s.wrap} data-conversion={state}>
      <p className="bp-label">Enquiry received</p>
      <h1 className={`bp-page-title ${s.title}`}>
        Your enquiry is <em>in.</em>
      </h1>
      <p className={`bp-lede ${s.lede}`}>
        A person reads it within one business day. Nothing else is needed from
        you right now.
      </p>

      <div className={s.card}>
        <SubmissionSuccess
          kicker="Filed"
          heading="It is on the desk."
          body="A named engineer replies from a real inbox, within one business day. If the brief needs a call, the reply will ask for one."
          referenceId={id}
        />
      </div>

      <ol className={s.next} aria-label="What happens next">
        <li>
          <span>Within one business day</span>
          <span>A person reads the brief and replies with a first read.</span>
        </li>
        <li>
          <span>If it needs a call</span>
          <span>The reply offers a ninety-minute session, credited against the work.</span>
        </li>
        <li>
          <span>Before anything is agreed</span>
          <span>Every price is published before you commit to anything.</span>
        </li>
      </ol>

      <div className={s.actions}>
        <Link href="/work" className="bp-btn bp-btn-ink">
          See the work
          <span className="bp-btn-arrow" aria-hidden="true">
            →
          </span>
        </Link>
        <Link href="/pricing" className="bp-btn bp-btn-pulse">
          How the price works
        </Link>
      </div>
    </div>
  );
}