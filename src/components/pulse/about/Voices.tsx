import Link from "next/link";
import { Portrait } from "@/components/pulse/Portrait";
import { crewJourney } from "@/content/crew-lines";
import { specialists } from "@/content/specialists";

/**
 * The studio in its engineers' own words. Twelve faces; choose one and read
 * the line that person works by, what they did here, and two things about
 * them. The choice is a native radio group and the panels are switched in the
 * stylesheet, so it works from the keyboard and before any script has loaded.
 */

/** Photographs published at 400px are drawn smaller than the rest. */
const modest = new Set(["aneeb", "hamza"]);
const tones = ["blue", "coral", "mint"] as const;

export function Voices() {
  return (
    <div className="bpa-voices">
      <div className="bpa-picks" role="radiogroup" aria-label="Choose a person">
        {specialists.map((person, index) => (
          <label key={person.id} className="bpa-pick">
            <input
              type="radio"
              name="bpa-voice"
              value={person.id}
              defaultChecked={index === 0}
              className="bp-sr"
            />
            <Portrait person={person} className="bpa-pick-face" sizes="56px" />
            <span className="bpa-pick-name">{person.name.split(" ")[0]}</span>
          </label>
        ))}
      </div>

      <div className="bpa-voice-set">
        {specialists.map((person, index) => {
          const first = person.name.split(" ")[0];
          return (
            <article
              key={person.id}
              className={`bpa-voice bpa-voice-${tones[index % tones.length]}${
                modest.has(person.id) ? " bpa-voice-modest" : ""
              }`}
            >
              <div className="bpa-voice-who">
                <span className="bpa-voice-shape" aria-hidden="true" />
                <Portrait
                  person={person}
                  className="bpa-voice-face"
                  sizes={modest.has(person.id) ? "240px" : "(max-width: 760px) 70vw, 340px"}
                />
              </div>
              <div className="bpa-voice-say">
                <blockquote className="bpa-voice-line">{person.philosophy}</blockquote>
                <p className="bpa-voice-name">
                  <b>{person.name}</b>
                  <span>{person.role}</span>
                </p>
                <dl className="bpa-voice-facts">
                  {crewJourney[person.id] ? (
                    <div>
                      <dt>Here</dt>
                      <dd>{crewJourney[person.id]}</dd>
                    </div>
                  ) : null}
                  {person.funFacts?.length ? (
                    <div>
                      <dt>Also</dt>
                      <dd>{person.funFacts.join(". ")}.</dd>
                    </div>
                  ) : null}
                </dl>
                <Link href={`/team/${person.id}`} className="bp-link">
                  {first}&rsquo;s profile
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
