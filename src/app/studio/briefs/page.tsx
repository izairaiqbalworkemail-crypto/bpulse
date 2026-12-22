import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { briefRegister } from "@/content/briefs";
import { briefState, expiryLabel, isValidToken } from "@/lib/briefs/token";
import { readSessionFromCookieHeader } from "@/lib/security/studio-auth";

export const dynamic = "force-dynamic";

const stateLabel: Record<string, string> = {
  open: "Open · link resolves",
  draft: "Draft · never resolves for a client",
  expired: "Expired · link stopped",
  revoked: "Revoked · link killed",
};

export default async function StudioBriefsPage() {
  const session = readSessionFromCookieHeader((await headers()).get("cookie"));
  if (!session) notFound();

  const register = briefRegister();
  const now = new Date();

  return (
    <section className="w-full bg-paper pb-24">
      <div className="grid-container pt-14">
        <p className="font-plex-mono text-[12px] uppercase tracking-[0.08em] text-quill/70">
          Briefs
        </p>
        <h1 className="mt-2 font-newsreader text-[38px] leading-[1.08] text-ink">
          Brief register
        </h1>
        <p className="mt-3 max-w-[58ch] font-newsreader text-[18px] leading-[1.5] text-quill">
          Every issued brief, its review state and whether its link still
          resolves. A draft never reaches a client. A revoked link stops
          immediately.
        </p>

        <div className="mt-10 border-t border-ink/15">
          {register.map((brief) => {
            const state = briefState(brief, now);
            return (
              <div
                key={brief.token}
                className="grid grid-cols-1 gap-4 border-b border-ink/10 py-6 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)] md:gap-10"
              >
                <div className="min-w-0">
                  <p className="font-plex-mono text-[11px] uppercase tracking-[0.06em] text-quill/60">
                    {brief.ref}
                    {brief.fixture ? " · fixture" : ""}
                  </p>
                  <p className="mt-2 font-newsreader text-[20px] leading-[1.25] text-ink">
                    {brief.clientName}
                  </p>
                  <p className="mt-1 font-plex-sans text-[14px] text-quill/80">
                    {brief.title}
                  </p>
                </div>

                <dl className="space-y-2 font-plex-mono text-[12px] text-quill/75">
                  <div>
                    <dt className="inline text-quill/50">Status: </dt>
                    <dd className="inline">{stateLabel[state]}</dd>
                  </div>
                  <div>
                    <dt className="inline text-quill/50">Reviewer: </dt>
                    <dd className="inline">{brief.reviewer ?? "none"}</dd>
                  </div>
                  <div>
                    <dt className="inline text-quill/50">Expires: </dt>
                    <dd className="inline">{expiryLabel(brief.expiresAt)}</dd>
                  </div>
                  <div>
                    <dt className="inline text-quill/50">Access: </dt>
                    <dd className="inline">
                      {brief.confidential ? "authenticated" : "link only"}
                    </dd>
                  </div>
                </dl>

                <div className="min-w-0 md:text-right">
                  <p className="break-all font-plex-mono text-[11px] leading-[1.5] text-quill/50">
                    {isValidToken(brief.token) ? brief.token : "invalid token"}
                  </p>
                  {state === "open" ? (
                    <Link
                      href={`/brief/${brief.token}`}
                      className="mt-3 inline-block font-plex-sans text-[14px] text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink"
                    >
                      Preview the brief
                    </Link>
                  ) : (
                    <p className="mt-3 font-plex-sans text-[14px] text-quill/60">
                      Preview blocked
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-12 max-w-[62ch] border-t border-ink/15 pt-8">
          <p className="font-plex-mono text-[11px] uppercase tracking-[0.06em] text-quill/60">
            How to issue one
          </p>
          <ol className="mt-4 space-y-3">
            {[
              "Generate a token: node -e \"console.log(require('crypto').randomBytes(32).toString('hex'))\".",
              "Add the entry to src/content/briefs/index.ts with status: \"draft\" and reviewer: null.",
              "Read it as the client would. Have a second person read it.",
              "Set reviewer to the person who read it, then status: \"approved\".",
              "Set expiresAt. When the matter moves on, set status: \"revoked\".",
            ].map((step, index) => (
              <li
                key={step}
                className="grid grid-cols-[2rem_minmax(0,1fr)] gap-3 border-t border-ink/10 pt-3 font-plex-sans text-[14px] leading-[1.55] text-quill"
              >
                <span className="font-plex-mono text-[12px] leading-[1.7] text-quill/50">
                  {`0${index + 1}`}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          <p className="mt-6 font-plex-sans text-[13px] leading-[1.6] text-quill/70">
            Briefs are held as reviewed content in this register rather than in
            the database, because the database is not reachable from this
            deployment. The link, the expiry and the revocation are all enforced
            in code. See{" "}
            <code className="font-plex-mono text-[12px]">
              docs/PULSE_CURRENT_STATE.md
            </code>{" "}
            for the blocker.
          </p>
        </div>
      </div>
    </section>
  );
}