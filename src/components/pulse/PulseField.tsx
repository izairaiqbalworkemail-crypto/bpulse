import { memo, useEffect, useId, useRef } from "react";
import styles from "./Hero.module.css";

/** Folds share a nose and a keel so the two wings can bank independently. */
export function PaperPlane() {
  const id = useId();
  return (
    <svg viewBox="-55 -64 190 136" fill="none" aria-hidden>
      <defs>
        <linearGradient id={id + "tip"} x1="0" y1="0" x2=".46" y2="1">
          <stop stopColor="#ffb341"/>
          <stop offset=".65" stopColor="#ff7025"/>
          <stop offset="1" stopColor="#f3470e"/>
        </linearGradient>
        <linearGradient id={id + "wing"} x1="0" y1="0" x2=".56" y2=".8">
          <stop stopColor="#ed3500"/>
          <stop offset=".58" stopColor="#ff5a0a"/>
          <stop offset="1" stopColor="#ff9d37"/>
        </linearGradient>
        <linearGradient id={id + "crease"} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#f94505"/>
          <stop offset=".53" stopColor="#a12405"/>
          <stop offset="1" stopColor="#ed4602"/>
        </linearGradient>
      </defs>
      <path d="M-6 6 -14 38 126 -57Z" fill={`url(#${id}crease)`}/>
      <path d="M-14 38 13 12 126 -57Z" fill="#9d2808"/>
      <path d="M-49 -20 126 -57 -6 7Z" fill={`url(#${id}tip)`}/>
      <path d="M-49 -20 126 -57 -6 7 112 -52Z" fill="#ffc569"/>
      <path d="M4 15 126 -57 39 64Z" fill={`url(#${id}wing)`}/>
      <path d="M4 15 126 -57 7 16 39 64Z" fill="#ff9653"/>
    </svg>
  );
}

function Flight({paused}: {paused:boolean}) {
  const plane = useRef<SVGGElement>(null);
  const trail = useRef<SVGPathElement>(null);
  const time = useRef(0);
  const route = "M460 360 C286 396 61 322 84 221 C105 131 230 268 99 278 C3 285 68 180 189 138";
  useEffect(() => {
    if (paused) return;
    const craft = plane.current!;
    const line = trail.current!;
    const sky = craft.ownerSVGElement!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let previous = 0;
    let visible = false;
    function fly(now: number) {
      time.current += Math.min(45, now - previous) / 1000;
      previous = now;
      const t = time.current;
      const x = 219 + 56*Math.sin(t * .66) + 17*Math.sin(t * 1.32);
      const y = 123 + 39*Math.sin(t * .66 + 2.75) - 13*Math.sin(t*1.32);
      const pitch = 7*Math.sin(t * 1.32 + 1) - 6*Math.cos(t*.66);
      const bank = 1 + .1*Math.sin(t * .66);
      craft.setAttribute("transform", `translate(${x} ${y}) rotate(${pitch}) scale(${bank} ${2-bank})`);
      line.setAttribute("d", route + ` Q${x-14} ${y+6} ${x} ${y}`);
      line.setAttribute("stroke-dashoffset", String(-t*13));
      frame = requestAnimationFrame(fly);
    }
    function sync() {
      cancelAnimationFrame(frame);
      if (visible && !reduce.matches && !document.hidden) {
        previous = performance.now();
        frame = requestAnimationFrame(fly);
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(sky);
    reduce.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      reduce.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [paused]);
  return (
    <svg className={styles.flight} viewBox="0 0 440 420" fill="none">
      <path ref={trail} d={route + " Q205 129 219 123"} stroke="#7588e8" strokeWidth="2" strokeDasharray="6 8" strokeLinecap="round"/>
      <g ref={plane} transform="translate(219 123)">
        <g className={styles.plane}><svg x="-55" y="-64" width="190" height="136"><PaperPlane/></svg></g>
      </g>
    </svg>
  );
}

function Clouds({right = false}: {right?: boolean}) {
  const id = useId();
  return <svg className={right ? styles.east : styles.west} viewBox="0 0 590 330" fill="none">
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2=".15" y2="1">
        <stop stopColor="white"/>
        <stop offset=".68" stopColor="#e0edff"/>
        <stop offset="1" stopColor="#bdd5ff"/>
      </linearGradient>
      <path id={id+"cloud"} d="M-80 310V35C-29 0 56 7 79 78Q124 55 161 103C209 39 318 61 328 140C363 131 394 150 397 178C466 146 535 205 520 268Q560 264 594 310Z"/>
    </defs>
    <g fill={`url(#${id})`}>
      <use href={"#"+id+"cloud"} opacity=".52" transform="translate(20 10)"/>
      <use href={"#"+id+"cloud"} transform="translate(-35 58) scale(.94 .9)"/>
      <use href={"#"+id+"cloud"} transform="translate(10 135) scale(.68 .62)"/>
    </g>
  </svg>
}

const lights = Array.from({length: 46}, (_,i)=>({
  left: ((17 + i * 73) % 101) + "%",
  top: (12 + (i * 39) % 74) + "%",
  width: (i % 5 === 0 ? 6 : 3) + "px",
  animationDelay: -i*.85+"s",
  animationDuration: 5+i%6+"s"
}));

export const PulseField = memo(function PulseField({paused}:{paused:boolean}) {
  return <div className={styles.sky} aria-hidden="true">
    <div className={styles.glow}/>
    <div className={styles.dots}/>
    <div className={styles.lights}>{lights.map((style,i)=><i key={i} style={style}/>)}</div>
    <div className={styles.horizon}>
      <div className={styles.sun} />
      <Clouds/>
      <Clouds right/>
      <Flight paused={paused}/>
    </div>
  </div>
});
