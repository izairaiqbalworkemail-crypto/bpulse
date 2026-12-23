import "@/app/pulse-start.css";
import type { Metadata } from "next";
import Link from "next/link";
import { MissionBuilder } from "@/components/start/MissionBuilder";
import { resolveOrigin } from "@/lib/intake/origin";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Start a project · Pulse Brief",
  description:
    "Build a project brief in six questions. Review the scope, compare published prices and save a copy before contacting the studio.",
  path: "/start",
});

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function StartPage({ searchParams }: Props) {
  const referral = resolveOrigin(await searchParams);
  const query = referral ? `?${new URLSearchParams(referral.origin)}` : "";

  return (
    <div className="bp-page sp-page">
      <section className="bp-shell sp-top" aria-labelledby="start-heading">
        <div>
          <h1 id="start-heading" className="bp-page-title sp-title">
            Start a <em>project.</em>
          </h1>
          <p className="bp-lede sp-lede">
            Six questions turn your idea into a brief you can edit, save or
            send.
          </p>
        </div>
        {referral ? (
          <div className="sp-origin">
            <span>Your starting point</span>
            <strong>{referral.referral}</strong>
          </div>
        ) : (
          <p className="sp-privacy">
            No account needed · You decide when to send
          </p>
        )}
      </section>

      <section className="bp-shell sp-stage" aria-label="Project brief builder">
        <MissionBuilder key={query} referral={referral} />
      </section>

      <section className="bp-shell sp-foot" aria-label="Other ways to start">
        <div className="sp-foot-card">
          <div>
            <p className="sp-foot-title">Prefer a quick note?</p>
            <p className="sp-foot-text">
              Tell us about your project in your own words.
            </p>
          </div>
          <Link href={`/contact${query}`} className="bp-link">
            Write a note
          </Link>
          <Link href={`/read${query}`} className="bp-btn bp-btn-quiet">
            Get a free review
          </Link>
        </div>
      </section>
    </div>
  );
}
