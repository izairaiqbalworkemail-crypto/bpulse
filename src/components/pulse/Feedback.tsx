import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import letters from "@/assets/illustrations/letters.png";
import { getSpecialist } from "@/content/specialists";
import { clientNotes, linkedInMilestone } from "@/content/profileHighlights";
import { projects } from "@/content/projects";
import { directory } from "./people/portfolio";
import s from "./Landing.module.css";
import f from "./Feedback.module.css";

export function Feedback() {
  const [index, setIndex] = useState(0);
  const note = clientNotes[index];
  const person = getSpecialist(note.person);

  return (
    <section id="feedback" className={`${s.section} ${f.feedback}`} aria-labelledby="bp-feedback-title">
      <div className="bp-shell">
        <div className={f.feature}>
          <Image className={f.letters} alt="" src={letters} sizes="(max-width: 680px) 22vw, (max-width: 1360px) 35vw, 440px" />
          <h2 className={s.title} id="bp-feedback-title">Client feedback<span>.</span></h2>
          <div aria-live="polite" aria-atomic="true" className={f.quote}>
            <figure key={note.person}>
              <blockquote cite={note.source}>“{note.text}”</blockquote>
              <figcaption>
                <b>{note.role}, {note.company}</b>
                <Link href={"/team/" + person.id}>Meet {person.name} <span aria-hidden>↗</span></Link>
              </figcaption>
            </figure>
          </div>
          <div className={s.browse} role="group" aria-label="Client feedback">
            <button type="button" aria-label="Previous client comment" onClick={()=>setIndex((index + clientNotes.length - 1) % clientNotes.length)}>←</button>
            <span>{index+1} / {clientNotes.length}</span>
            <button type="button" aria-label="Next client comment" onClick={()=>setIndex((index + 1) % clientNotes.length)}>→</button>
          </div>
        </div>
        <ul className={f.stats} aria-label="Studio and network">
          <li><Link href="/work"><strong>{projects.length}</strong>Projects in the library <span aria-hidden>↗</span></Link></li>
          <li><Link href="/team"><strong>{directory.length}</strong>Specialist profiles <span aria-hidden>↗</span></Link></li>
          <li><strong>Top Rated</strong>Talent on Upwork</li>
          <li>
            <strong>{linkedInMilestone.count}</strong>
            LinkedIn followers each
            <div className={f.names}>
              {linkedInMilestone.people.map(id=>(
                <Link key={id} href={"/team/"+id}>{getSpecialist(id).name.split(" ")[0]}</Link>
              ))}
            </div>
          </li>
        </ul>
      </div>
    </section>
  );
}
