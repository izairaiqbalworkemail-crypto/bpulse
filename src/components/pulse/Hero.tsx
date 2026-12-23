import { useState } from "react";
import type { HomePath } from "./homePaths";
import { ProjectStrip } from "./ProjectStrip";
import { PulseField } from "./PulseField";
import styles from "./Hero.module.css";

export function Hero({path}: {path:HomePath}) {
  const [paused, setPaused] = useState(false);
  return (
    <section className={styles.heroBand} data-paused={paused} aria-labelledby="bp-hero-title">
      <PulseField paused={paused}/>
      <div className={styles.intro}>
        <p className={styles.studio}><i aria-hidden/> Independent software studio</p>
        <h1 id="bp-hero-title" className={styles.title}>
          {path.headline[0]}{" "}
          <span>{path.headline[1]}</span>
        </h1>
        <p className={styles.description}>{path.intro}</p>
        <div className={styles.actions}>
          <a href="#start" className="bp-btn bp-btn-pulse">
            Get a free review
            <svg viewBox="0 0 20 20" aria-hidden><path d="M3 10h14m-6-6 6 6-6 6"/></svg>
          </a>
          <a href="#work" className="bp-btn bp-btn-quiet">
            See our work
            <svg viewBox="0 0 20 20" aria-hidden><path d="M10 3v14m-6-6 6 6 6-6"/></svg>
          </a>
        </div>
      </div>
      <ProjectStrip/>
      <button type="button" className={styles.pause} onClick={()=>setPaused(!paused)}
        aria-label={paused ? "Play hero animation" : "Pause hero animation"}>
        <svg viewBox="0 0 20 20" width="18" height="18" fill="currentColor" aria-hidden>
          <path d={paused ? "M5 3 17 10 5 17Z" : "M5 4h3.5v12H5zm6.5 0H15v12h-3.5z"}/>
        </svg>
      </button>
    </section>
  );
}
