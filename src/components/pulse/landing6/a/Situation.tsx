import { Reveal } from "../Reveal";
import { Section } from "../Shell";
import { situations } from "./data";
import { InView } from "./InView";
import { k, QuietLink } from "./kit";
import s from "./Situation.module.css";
import { SituationDrawing } from "./SituationDiagrams";

/**
 * Episode 2. A three-way switch built on radio inputs, so it works from the
 * keyboard (arrow keys) and without scripts. Each situation shows two drawings
 * on one canvas: what goes wrong, and what the studio does instead.
 */
export function Situation() {
  const items = situations();
  return (
    <Section
      id="situation"
      tone="white"
      layout="giant"
      wipe="right"
      bones={[
        [4, 3, "01 · three situations"],
        [4, 3, "02 · what goes wrong"],
        [4, 3, "03 · what we do instead"],
      ]}
      index="02"
      eyebrow="The situation"
      title={["Three places", "founders get stuck"]}
      lede="Choose the one closest to yours. The drawing shows what usually goes wrong, and what we do instead."
    >
      <Reveal>
        <InView className={s.root}>
          <fieldset className={s.tabs}>
            <legend className={k.sr}>Choose the situation closest to yours</legend>
            {items.map((item, i) => (
              <label key={item.id} className={s.tab}>
                <input className={k.sr} type="radio" name="l5-situation" value={i} defaultChecked={i === 0} />
                <span className={s.tag}>{item.tag}</span>
                <span className={s.say}>{item.say}</span>
                <span className={s.short}>{item.short}</span>
              </label>
            ))}
          </fieldset>

          <div className={s.canvas}>
            {items.map((item, i) => (
              <article key={item.id} className={s.panel} data-i={i} aria-label={item.say}>
                <p className={s.quote}>{item.say}</p>
                <div className={s.lanes}>
                  <figure className={s.lane} data-side="wrong">
                    <figcaption className={s.laneHead}>What goes wrong</figcaption>
                    <SituationDrawing id={item.id} side="wrong" meter={item.meter} />
                    <p className={s.caption}>{item.wrong}</p>
                  </figure>
                  <span className={s.turn} aria-hidden="true">
                    <svg viewBox="0 0 16 16">
                      <path d="M3 8h10M9 4l4 4-4 4" />
                    </svg>
                  </span>
                  <figure className={s.lane} data-side="instead">
                    <figcaption className={s.laneHead}>What we do instead</figcaption>
                    <SituationDrawing id={item.id} side="instead" meter={item.meter} />
                    <p className={s.caption}>{item.instead}</p>
                  </figure>
                </div>
                <footer className={s.foot}>
                  <QuietLink href={item.link.href}>{item.link.label}</QuietLink>
                </footer>
              </article>
            ))}
          </div>
        </InView>
      </Reveal>
    </Section>
  );
}
