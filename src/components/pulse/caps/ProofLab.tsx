"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { extractSignals } from "@/lib/match/engine";
import { getSignal } from "@/content/signals";
import { closestReadingLot } from "@/lib/reading-match";
import { missionsForSignal, type MissionCategory } from "@/content/missions";

export type LabMission = {
  slug: string;
  name: string;
  category: MissionCategory;
  price: string;
};

/** Synthetic inputs. None of these is a real client's description. */
const samples: { id: string; label: string; text: string }[] = [
  {
    id: "unshipped",
    label: "A build that will not ship",
    text: "The product has been on staging for months. There is no deploy path — production has never seen it. Shipping means a human checklist and a copy-paste, and there is no rollback if the release goes wrong.",
  },
  {
    id: "model",
    label: "A model nobody can trust",
    text: "The intelligence lives in a notebook. It has never been deployed. There are no evals, so when the model is wrong nothing notices, and when it is slow there is no fallback underneath.",
  },
  {
    id: "fragile",
    label: "A live product nobody owns",
    text: "It is live but nothing watches it run. Environments have drifted so staging is not production. One person knows the whole picture and nobody owns getting it out the door.",
  },
];

/** The description again, with every phrase the extractor matched underlined. */
function marked(text: string, phrases: string[]): ReactNode[] {
  const lower = text.toLowerCase();
  const spans: [number, number][] = [];
  for (const phrase of phrases) {
    const needle = phrase.toLowerCase();
    if (!needle) continue;
    let from = lower.indexOf(needle);
    while (from !== -1) {
      spans.push([from, from + needle.length]);
      from = lower.indexOf(needle, from + needle.length);
    }
  }
  spans.sort((a, b) => a[0] - b[0]);
  const out: ReactNode[] = [];
  let at = 0;
  for (const [from, to] of spans) {
    if (from < at) continue;
    if (from > at) out.push(text.slice(at, from));
    out.push(<mark key={from}>{text.slice(from, to)}</mark>);
    at = to;
  }
  if (at < text.length) out.push(text.slice(at));
  return out;
}

/**
 * The proof lab. The real extraction logic that powers the Read, run in the
 * browser against synthetic input. Nothing is sent, nothing is stored.
 */
export function ProofLab({ missions }: { missions: LabMission[] }) {
  const [text, setText] = useState(samples[0].text);
  const [activeSample, setActiveSample] = useState(samples[0].id);

  const extraction = useMemo(() => extractSignals(text), [text]);
  const selected = extraction.hits.map((hit) => hit.signalId);

  const matchedMissions = useMemo(() => {
    const seen = new Map<string, LabMission>();
    for (const signal of selected) {
      for (const mission of missionsForSignal(signal)) {
        const known = missions.find((item) => item.slug === mission.slug);
        if (known) seen.set(known.slug, known);
      }
    }
    return [...seen.values()].slice(0, 3);
  }, [missions, selected]);

  const closest = useMemo(() => closestReadingLot(selected), [selected]);
  const phrases = extraction.hits.flatMap((hit) => hit.phrases);

  return (
    <div className="bpc-lab">
      {/* ── What goes in ── */}
      <div className="bpc-lab-in">
        <p className="bpc-sub">Try a synthetic example</p>
        <div className="bpc-lab-samples" role="group" aria-label="Sample descriptions">
          {samples.map((sample) => (
            <button
              key={sample.id}
              type="button"
              aria-pressed={activeSample === sample.id}
              onClick={() => {
                setText(sample.text);
                setActiveSample(sample.id);
              }}
              className={activeSample === sample.id ? "bpc-lab-sample is-on" : "bpc-lab-sample"}
            >
              {sample.label}
            </button>
          ))}
        </div>

        <label htmlFor="lab-input" className="bpc-lab-label">
          Describe a build in your own words
        </label>
        <textarea
          id="lab-input"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setActiveSample("custom");
          }}
          rows={7}
          className="bpc-lab-text"
        />
        <p className="bpc-lab-note">Runs in this browser · nothing sent</p>

        {phrases.length > 0 ? (
          <div className="bpc-lab-marked" aria-live="polite">
            <p className="bpc-sub">The phrases it matched</p>
            <p className="bpc-lab-echo">{marked(text, phrases)}</p>
          </div>
        ) : null}
      </div>

      {/* ── What comes out ── */}
      <div className="bpc-lab-out" aria-live="polite">
        <p className="bpc-sub">What the extractor found</p>

        {extraction.hits.length === 0 ? (
          <p className="bpc-lab-empty">
            No recognised condition in that description. The extractor matches
            phrases it has already seen in real engagements; it does not guess.
            Try a sample, or <Link href="/read">send the real thing</Link>.
          </p>
        ) : (
          <div key={selected.join("|")} className="bpc-lab-result">
            <ol className="bpc-lab-hits">
              {extraction.hits.map((hit) => (
                <li key={hit.signalId} className="bpc-lab-hit">
                  <span className="bp-chip bp-chip-mist">{hit.category}</span>
                  <p className="bpc-lab-hit-says">{getSignal(hit.signalId).says}</p>
                  {hit.quote ? (
                    <p className="bpc-lab-hit-quote">“{hit.quote}”</p>
                  ) : null}
                </li>
              ))}
            </ol>
            <p className="bpc-lab-count">
              {extraction.count} conditions recognised from {extraction.rawHits} phrase
              matches.
            </p>

            <div className="bpc-lab-block">
              <p className="bpc-sub">Missions that close these</p>
              {matchedMissions.length === 0 ? (
                <p className="bpc-lab-body">
                  No published mission closes this exact set yet. The Read is how we
                  name it.
                </p>
              ) : (
                <ul className="bpc-lab-missions">
                  {matchedMissions.map((mission) => (
                    <li key={mission.slug}>
                      <Link href={`/missions/${mission.slug}`}>
                        <span>{mission.name}</span>
                        <span>{mission.price}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="bpc-lab-block">
              <p className="bpc-sub">Closest finished project</p>
              {closest ? (
                <>
                  <p className="bpc-lab-case">
                    <Link href={`/work/${closest.lot.slug}`}>{closest.lot.client}</Link>
                    <span>{closest.lot.title}</span>
                  </p>
                  <p className="bpc-lab-body">
                    {closest.shared} of your {closest.selected} conditions appear on
                    this engagement. That is a similarity of condition, not a claim
                    about your outcome.
                  </p>
                </>
              ) : (
                <p className="bpc-lab-body">
                  Two or more conditions are needed before a case can be suggested.
                  This is deliberate: one condition matches everything.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
