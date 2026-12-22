import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/PageHero";
import { Episode, EpisodeHead } from "@/components/episode/Episode";
import { Reveal } from "@/components/landing/Reveal";
import { DataLine } from "@/components/primitives/DataLine";
import { Credit } from "@/components/primitives/Credit";
import { briefByToken, briefs } from "@/content/briefs";
import { missionBySlug } from "@/content/missions";
import { getSpecialist } from "@/content/specialists";
import { brand } from "@/config/brand";
import {
  briefState,
  expiryLabel,
  isPublicBrief,
  isValidToken,
} from "@/lib/briefs/token";
import { readSessionFromCookieHeader } from "@/lib/security/studio-auth";

// Only tokens in the register resolve. Everything else is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return briefs.map((brief) => ({ token: brief.token }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const brief = isValidToken(token) ? briefByToken(token) : null;
  if (!brief) return notFound();

  return {
    title: brief.title,
    description: brief.summary,
    // A brief is addressed, not published. Never indexed, never archived, and
    // never sent as a referrer to a third party.
    robots: { index: false, follow: false, nocache: true },
    referrer: "no-referrer",
    alternates: { canonical: `${brand.url}/brief/${brief.token}` },
  };
}

export default async function BriefPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!isValidToken(token)) notFound();

  const brief = briefByToken(token);
  if (!brief) notFound();

  const state = briefState(brief, new Date());
  if (state !== "open") notFound();

  // Confidential briefs are only served to a studio session. The 404 is the
  // same as an unknown token, so the link does not confirm existence.
  if (!isPublicBrief(brief)) {
    const session = readSessionFromCookieHeader((await headers()).get("cookie"));
    if (!session) notFound();
  }

  const missions = brief.missionSlugs
    .map((slug) => missionBySlug(slug))
    .filter((mission) => mission !== null);
  const people = brief.engineerIds.map((id) => getSpecialist(id));

  return (
    <>
      <PageHero
        kicker={`Brief · ${brief.ref}`}
        title={brief.title}
        dek={brief.summary}
        actionHref="/read"
        actionLabel="Get my free read"
      />

      {brief.fixture ? (
        <Episode labelledBy="fixture" tone="paper" size="short">
          <p className="border border-ink/25 bg-paper-card p-5 font-plex-sans text-[15px] leading-[1.55] text-ink">
            <strong className="font-medium">Sample brief.</strong> The company
            named here is a fixture, issued so the shape of the document can be
            seen. It is not a real client and describes no real engagement.
          </p>
        </Episode>
      ) : null}

      <Episode labelledBy="matter" tone="paper" size="short">
        <EpisodeHead
          n="01"
          kicker="THE MATTER"
          id="matter"
          heading="What you described."
        />

        <dl className="mt-10 grid grid-cols-1 gap-x-12 gap-y-5 md:grid-cols-2">
          <DataLine label="Issued" value={brief.issuedAt} />
          <DataLine label="Link expires" value={expiryLabel(brief.expiresAt)} />
          <DataLine label="Reviewed by" value={brief.reviewer ?? "not reviewed"} mono={false} />
          <DataLine
            label="Confidential"
            value={brief.confidential ? "Yes · authenticated access" : "No"}
            mono={false}
          />
        </dl>

        <p className="mt-10 font-plex-mono text-[11px] uppercase tracking-[0.06em] text-label">
          What you told us
        </p>
        <ul className="mt-4 space-y-3">
          {brief.requirements.map((item) => (
            <li
              key={item}
              className="border-t border-ink/10 pt-3 font-plex-sans text-[16px] leading-[1.55] text-quill"
            >
              {item}
            </li>
          ))}
        </ul>
      </Episode>

      <Episode labelledBy="approach" tone="cocoa">
        <EpisodeHead
          n="02"
          kicker="THE APPROACH"
          id="approach"
          tone="cocoa"
          heading="How we would start."
        />

        <ol className="mt-10 space-y-3">
          {brief.approach.map((item, index) => (
            <li
              key={item}
              className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-3 border-t border-paper/15 pt-3"
            >
              <span className="font-plex-mono text-[12px] leading-[1.7] text-label">
                {`0${index + 1}`}
              </span>
              <span className="font-plex-sans text-[16px] leading-[1.6] text-read">
                {item}
              </span>
            </li>
          ))}
        </ol>

        <p className="mt-12 font-plex-mono text-[11px] uppercase tracking-[0.06em] text-label">
          Preliminary scope
        </p>
        <ul className="mt-4 space-y-3">
          {brief.preliminaryScope.map((item) => (
            <li
              key={item}
              className="border-t border-paper/15 pt-3 font-plex-sans text-[15px] leading-[1.55] text-read"
            >
              {item}
            </li>
          ))}
        </ul>

        <p className="mt-12 max-w-[52ch] border-t border-paper/20 pt-6 font-plex-sans text-[14px] leading-[1.6] text-read/85">
          This is a preliminary scope. It is not a statement of work and not a
          binding quotation. Scope is locked and versioned after a Check has read
          the repository, and every change after that is priced and re-signed.
        </p>
      </Episode>

      <Episode labelledBy="people" tone="paper">
        <EpisodeHead
          n="03"
          kicker="WHO WOULD TAKE IT"
          id="people"
          heading="Named people."
        >
          Assignment is public. If the name below is on an engagement when you
          write, we will say so and name the alternative.
        </EpisodeHead>

        <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2">
          {people.map((person) => (
            <Reveal key={person.id}>
              <div className="border-t border-ink/15 pt-6">
                <Credit
                  name={person.name}
                  capability={person.role}
                  portraitSrc={person.photo}
                />
                <Link
                  href={`/team/${person.id}`}
                  className="mt-4 inline-block font-plex-sans text-[14px] text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink"
                >
                  Read the profile
                </Link>
              </div>
            </Reveal>
          ))}
        </div>

        {missions.length > 0 ? (
          <div className="mt-14 border-t border-ink/15 pt-8">
            <p className="font-plex-mono text-[11px] uppercase tracking-[0.06em] text-label">
              The missions this brief draws on
            </p>
            <ul className="mt-4 space-y-2">
              {missions.map((mission) => (
                <li
                  key={mission.slug}
                  className="border-t border-ink/10 pt-3"
                >
                  <Link
                    href={`/missions/${mission.slug}`}
                    className="font-plex-sans text-[15px] text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink"
                  >
                    {mission.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </Episode>

      <Episode labelledBy="terms" tone="signal">
        <EpisodeHead
          n="04"
          kicker="THE TERMS"
          id="terms"
          tone="signal"
          heading="The estimate, and what it is."
        />

        <dl className="mt-10 grid grid-cols-1 gap-x-12 gap-y-5 md:grid-cols-2">
          <DataLine label="Preliminary estimate" value={brief.estimate} mono={false} />
          <DataLine label="Link expires" value={expiryLabel(brief.expiresAt)} />
        </dl>

        <p className="mt-10 max-w-[58ch] font-plex-sans text-[15px] leading-[1.65] text-read">
          {brief.estimateNote}
        </p>

        <div className="mt-12 border-t border-paper/20 pt-8">
          <p className="font-plex-mono text-[11px] uppercase tracking-[0.06em] text-label">
            Next action
          </p>
          <p className="mt-3 max-w-[52ch] font-newsreader text-[22px] leading-[1.3] text-paper">
            {brief.nextAction}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-6">
            <Link
              href="/read"
              className="inline-flex items-center rounded-full bg-gold px-6 py-3 font-plex-sans text-[15px] font-medium text-ink transition-transform duration-300 ease-[cubic-bezier(.22,1,.36,1)] active:scale-[0.98]"
            >
              Get my free read
            </Link>
            <Link
              href="/start"
              className="font-plex-sans text-[15px] text-paper underline decoration-paper/40 underline-offset-4 hover:decoration-paper"
            >
              Describe what is stuck
            </Link>
          </div>
        </div>

        <p className="mt-12 max-w-[58ch] font-plex-sans text-[13px] leading-[1.6] text-read/75">
          This link is personal to you and expires on{" "}
          {expiryLabel(brief.expiresAt)}. It is not indexed and should not be
          forwarded. If it stops working, write to{" "}
          <a
            href={`mailto:${brand.contact.email}`}
            className="underline underline-offset-4"
          >
            {brand.contact.email}
          </a>{" "}
          and we will issue a new one.
        </p>
      </Episode>
    </>
  );
}