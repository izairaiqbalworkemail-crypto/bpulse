import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { projects } from "@/content/projects";
import { getSpecialist } from "@/content/specialists";
import { StudySequence } from "./StudySequence";
import { projectArtwork } from "./projectArtwork";
import type { HomePath } from "./homePaths";
import type { StartEnquiry } from "./useHomePath";
import s from "./Landing.module.css";

export function Work({ path, onStart }: { path: HomePath; onStart: StartEnquiry }) {
  const [selection, setSelection] = useState(0);
  const { project, question, answer } = path.stories[selection];
  const {src, editorial} = projectArtwork(project);
  const href = "/work/" + project.lotSlug;

  return (
    <section id="work" aria-labelledby="bp-work-title" className={s.section}>
      <div className="bp-shell">
        <header className={s.heading}>
          <div className={s.sectionIntro}>
            <h2 className={s.title} id="bp-work-title">
              Selected work<span>.</span>
            </h2>
            <p>Pick a project and walk through one feature, step by step.</p>
          </div>
          <Link className={s.textLink} href="/work">
            All {projects.length} projects <span aria-hidden>↗</span>
          </Link>
        </header>
        <div className={s.index} role="group" aria-label="Featured projects">
          {path.stories.map(({project: p},i)=>(
            <button key={p.id} type="button" aria-pressed={i===selection}
              aria-controls="bp-work-story" onClick={()=>setSelection(i)}>
              <b>{p.name}</b>
              <span>{p.industry}</span>
            </button>
          ))}
        </div>
        <div id="bp-work-story" className={s.gallery}>
          <div className={s.exhibit} key={project.id}>
            {src && <Link className={s.art} href={href} aria-label={"Open " + project.name} >
              <Image src={src} alt="" fill sizes="(max-width: 780px) 92vw, (max-width:1360px) 48vw, 625px" style={{objectFit: editorial ? "cover" : "contain"}} />
            </Link>}
            <StudySequence project={project} />
          </div>
          <div aria-live="polite" aria-atomic="true">
            <article className={s.story} key={project.id}>
              <p className={s.eyebrow}>{project.name} · {project.kind === "studio" ? "Studio product" : "Engineering study"}</p>
              <h3>{question}</h3>
              <p>{answer}</p>
              {project.contributions.map(c=>(
                <p key={c.personId} className={s.credit}>
                  <Link href={"/team/" + c.personId}>{getSpecialist(c.personId).name}</Link>
                  {" "}· {c.line}
                </p>
              ))}
              <div className={s.actions}>
                <button className="bp-btn bp-btn-pulse" type="button" onClick={()=>onStart({project:project.id})}>
                  Discuss similar work <span aria-hidden>→</span>
                </button>
                <Link href={href} className={s.textLink}>
                  Read case study <span aria-hidden>↗</span>
                </Link>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
