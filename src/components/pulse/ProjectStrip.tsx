import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { getProject, projects } from "@/content/projects";
import { projectArtwork } from "./projectArtwork";
import styles from "./Hero.module.css";

const covers = ["dubizzle-motors", "sully", "deepidv", "olx-mall", "mythos-archive"].map(getProject);

export function ProjectStrip() {
  const list = useRef<HTMLUListElement>(null);
  function move(direction: number) {
    const rail = list.current!;
    const stride = rail.children[1].getBoundingClientRect().left - rail.children[0].getBoundingClientRect().left;
    const next = (Math.round(rail.scrollLeft / stride) + direction + covers.length) % covers.length;
    rail.scrollTo({left: next * stride});
  }
  return (
    <nav aria-label="Project library" className={styles.library}>
      <ul className={styles.track} ref={list} id="bp-hero-projects">
        {covers.map(project => (
          <li key={project.id}>
            <Link className={styles.cover} href={"/work/"+project.lotSlug} aria-label={project.name + " · Engineering study"}>
              <Image
                src={projectArtwork(project).src!}
                fill
                sizes="(max-width: 760px) 60vw, (max-width: 1430px) 20vw, 300px"
                alt=""
                loading="eager"
                style={{objectFit:"cover",objectPosition:project.id==="mythos-archive"?"right center":"center"}}
              />
              <span className={styles.caption}>
                <span>
                  <small>{project.industry}</small>
                  <strong>{project.id==="olx-mall"?"OLX Mall":project.name}</strong>
                </span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
                  <path d="M5 19 19 5M6 5h13v13"/>
                </svg>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <div className={styles.controls}>
        <button type="button" aria-label="Previous projects" aria-controls="bp-hero-projects" onClick={()=>move(-1)}>←</button>
        <Link href="/work">Explore all {projects.length} projects <span aria-hidden>↗</span></Link>
        <button type="button" aria-label="Next projects" aria-controls="bp-hero-projects" onClick={()=>move(1)}>→</button>
      </div>
    </nav>
  );
}
