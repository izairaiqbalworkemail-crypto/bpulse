"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

import { SubmissionSuccess } from "@/components/intake/SubmissionSuccess";
import { trackGaLead } from "@/lib/analytics/ga";
import { trackAdsConversion } from "@/lib/analytics/google";
import { isSubmissionId, type EnquiryReceipt } from "@/lib/intake/receipt";
import s from "./thank-you.module.css";

type ClaimState = "checking" | "first" | "first-unconfigured" | "repeat" | "none";
type ReceiptState = "checking" | "filed" | "missing" | "unverified";

function formatReceived(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Karachi",
    timeZoneName: "short",
  }).format(date);
}

function inboxCopy(receipt: EnquiryReceipt): string {
  if (receipt.visitorNotified) {
    if (receipt.emailOnly) return "Check your inbox for the confirmation. We’ll follow up by email.";
    return "Check your email for a link to your private workspace. It expires in 15 minutes.";
  }
  if (receipt.hasVisitorEmail && receipt.visitorNotified === false) {
    return "The brief is filed. A confirmation email has not left yet, so keep this reference.";
  }
  return "A person replies from the studio inbox. Keep this reference if you write again.";
}

/**
 * The claim is what makes the conversion single-use: the page can be
 * refreshed or opened again, but only the first claim for a real submission
 * returns `first: true`. The receipt lookup is separate, so a refresh still
 * shows that the brief is on the desk.
 */
export function ThankYou({ id }: { id?: string }) {
  const valid = isSubmissionId(id);
  const [claim, setClaim] = useState<ClaimState>(valid ? "checking" : "none");
  const [receiptState, setReceiptState] = useState<ReceiptState>(valid ? "checking" : "missing");
  const [receipt, setReceipt] = useState<EnquiryReceipt | null>(null);
  const started = useRef(false);
  const leadSent = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    if (!valid || !id) return;

    void (async () => {
      try {
        const response = await fetch(`/api/intake/receipt?id=${encodeURIComponent(id)}`, {
          cache: "no-store",
        });
        const data = (await response.json().catch(() => null)) as EnquiryReceipt | null;
        if (response.status === 404 || response.status === 400) {
          setReceiptState("missing");
          return;
        }
        if (!response.ok || !data?.ok || !data.filed) {
          setReceiptState("unverified");
          return;
        }
        setReceipt(data);
        setReceiptState("filed");
      } catch {
        setReceiptState("unverified");
      }
    })();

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
          setClaim("none");
          return;
        }
        if (!data.first) {
          setClaim("repeat");
          return;
        }
        setClaim(trackAdsConversion() ? "first" : "first-unconfigured");
      } catch {
        setClaim("none");
      }
    })();
  }, [id, valid]);

  useEffect(() => {
    if (leadSent.current) return;
    if (claim !== "first" && claim !== "first-unconfigured") return;
    if (receiptState === "checking" || receiptState === "missing") return;
    leadSent.current = true;
    trackGaLead(receipt?.kind);
  }, [claim, receipt, receiptState]);

  if (receiptState === "missing") {
    return (
      <div className={s.wrap} data-conversion={claim} data-receipt="missing">
        <p className="bp-label">No receipt on this link</p>
        <h1 className={`bp-page-title ${s.title}`}>
          This page is not a <em>filing.</em>
        </h1>
        <p className={`bp-lede ${s.lede}`}>
          A real enquiry ends on a receipt with a studio reference. If you just
          sent a brief, write to the studio and quote what you sent.
        </p>
        <div className={s.actions}>
          <a href="mailto:contact@bpulse.dev" className="bp-btn bp-btn-ink">
            Email the studio
            <span className="bp-btn-arrow" aria-hidden="true">
              →
            </span>
          </a>
          <Link href="/contact" className="bp-btn bp-btn-pulse">
            Send a brief
          </Link>
        </div>
      </div>
    );
  }

  const received = formatReceived(receipt?.receivedAt ?? null);

  return (
    <div className={s.wrap} data-conversion={claim} data-receipt={receiptState}>
      <p className="bp-label">Enquiry received</p>
      <h1 className={`bp-page-title ${s.title}`}>
        Your enquiry is <em>in.</em>
      </h1>
      <p className={`bp-lede ${s.lede}`}>
        The studio has the brief. A person reads it within one business day.
        Nothing else is needed from you right now.
      </p>

      <div className={s.card}>
        <SubmissionSuccess
          kicker="Filed with the studio"
          heading="It is on the desk."
          body={
            receipt
              ? inboxCopy(receipt)
              : receiptState === "unverified"
                ? "Keep this reference. A person still reads the brief within one business day."
                : "Checking the studio record for this reference."
          }
          referenceId={id}
          emailed={receipt?.visitorNotified ?? undefined}
        />

        <dl className={s.receipt} aria-label="Studio receipt">
          <div>
            <dt>Desk</dt>
            <dd>
              {receiptState === "filed"
                ? "Filed"
                : receiptState === "unverified"
                  ? "Reference kept"
                  : "Checking"}
            </dd>
          </div>
          <div>
            <dt>Reference</dt>
            <dd className={s.ref}>{id}</dd>
          </div>
          <div>
            <dt>Received</dt>
            <dd>{received ?? "Just now"}</dd>
          </div>
          <div>
            <dt>Your inbox</dt>
            <dd>
              {receipt?.visitorNotified
                ? "Confirmation sent"
                : receipt?.hasVisitorEmail && receipt.visitorNotified === false
                  ? "Confirmation pending"
                  : "Reply from the studio"}
            </dd>
          </div>
        </dl>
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
        {receipt && !receipt.emailOnly && (
          <a href="/workspace" className="bp-btn bp-btn-ink">Open your workspace</a>
        )}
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
