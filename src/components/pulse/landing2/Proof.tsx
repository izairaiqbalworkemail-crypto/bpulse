"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { getProject, projects, projectStatusLabel, type ProjectEntry } from "@/content/projects";
import { projectArtwork } from "../projectArtwork";
import { Reveal } from "./bits";
import { usePointerVars, useScrollVars, useSeen } from "./motion";
import shared from "./landing.module.css";
import s from "./Proof.module.css";

/** The three studies with commissioned covers. Each is labelled as a study. */
const featured = ["deepidv", "sully", "olx-mall"].map(getProject);
const curtain = ["blue", "mint", "coral"] as const;

function Cover({ project, index }: { project: ProjectEntry; index: number }) {
  const frame = useRef<HTMLAnchorElement>(null);
  const [seenRef, seen] = useSeen<HTMLElement>("0px 0px -18% 0px");
  usePointerVars(frame);
  useScrollVars(frame);
  const { src } = projectArtwork(project);

  return (
    <article
      ref={seenRef}
      className={s.item}
      data-n={index}
      data-cover
      data-in={seen ? "1" : undefined}
    >
      <Link ref={frame} href={"/work/" + project.lotSlug} className={s.frame}>
        <span className={s.tilt}>
          <span className={s.art} data-art>
            {src && (
              <Image
                src={src}
                alt=""
                fill
                sizes="(max-width: 760px) 92vw, (max-width: 1360px) 56vw, 760px"
              />
            )}
          </span>
          <span className={s.curtain} data-tone={curtain[index]} data-curtain aria-hidden />
          <span className={s.open} aria-hidden>
            Open
          </span>
        </span>
        <span className={s.caption} data-cap>
          <span className={s.status}>
            {projectStatusLabel[project.status]} · {project.industry}
          </span>
          <strong>{project.name}</strong>
          <span className={s.scope}>{project.scope}</span>
        </span>
      </Link>
    </article>
  );
}

export function Proof() {
  return (
    <section id="work" className={`${shared.section} ${s.proof}`} aria-labelledby="l2-proof-title">
      <div className={`${shared.shell} ${s.layout}`}>
        <Reveal as="header" className={`${shared.head} ${s.head}`}>
          <h2 id="l2-proof-title" className={shared.h2}>
            Engineering you can <em>inspect.</em>
          </h2>
          <p className={shared.lede}>
            These are engineering studies: how a pattern gets built, not a claim that we delivered
            for that company.
          </p>
        </Reveal>
        {featured.map((project, index) => (
          <Cover key={project.id} project={project} index={index} />
        ))}
        <Reveal kind="scale" className={s.all}>
          <Link href="/work" className={s.disc}>
            <span>
              All {projects.length}
              <br />
              projects
            </span>
            <svg viewBox="0 0 16 16" aria-hidden>
              <path d="M4 12 12 4M5.5 4H12v6.5" />
            </svg>
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
