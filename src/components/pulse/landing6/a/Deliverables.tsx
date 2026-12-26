import type { ReactNode } from "react";
import { Section } from "../Shell";
import { deliverables } from "./data";
import s from "./Deliverables.module.css";
import { InView } from "./InView";
import { at, cx, k, QuietLink } from "./kit";
import { Timeline } from "./Timeline";

const glyphs: Record<string, ReactNode> = {
  reply: <path d="M4 2.5h6l2.5 2.5v8.5H4zM10 2.5V5h2.5M6 8h4.5M6 10.5h3" />,
  scope: <path d="M3 2.5h10v11H3zM5.5 6h5M5.5 8.5h5M5.5 11h2.5" />,
  people: <path d="M8 8.2a2.6 2.6 0 100-5.2 2.6 2.6 0 000 5.2zM3 13.5c.6-3.2 9.4-3.2 10 0" />,
  updates: <path d="M2.5 3.5h11v10h-11zM2.5 6.5h11M5.5 2v3M10.5 2v3M5.3 9.8l1.5 1.5 3-3.2" />,
  handover: <path d="M3.5 2.5h9v11l-1.5-1-1.5 1-1.5-1-1.5 1-1.5-1-1.5 1zM6 6h4M6 8.5h4" />,
};

function Tick() {
  return (
    <svg className={s.tick} viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="8" />
      <path d="M4.6 8.3l2.2 2.2 4.6-4.9" />
    </svg>
  );
}

const Lines = ({ w }: { w: number[] }) => (
  <span className={s.lines} aria-hidden="true">
    {w.map((width, i) => (
      <i key={i} style={{ width: `${width}%` }} />
    ))}
  </span>
);

function Stop({ i, id, when, title, children }: { i: number; id: string; when: string; title: string; children: ReactNode }) {
  return (
    <li className={s.stop}>
      <p className={cx(s.when, k.fade)} style={at(0.25 + i * 0.22)}>
        <i className={s.node} />
        <b>{String(i + 1).padStart(2, "0")}</b>
        {when}
      </p>
      <article className={cx(s.card, k.pop)} style={at(0.35 + i * 0.22)}>
        <header className={s.head}>
          <svg className={s.glyph} viewBox="0 0 16 16" aria-hidden="true">
            {glyphs[id]}
          </svg>
          <h3 className={s.title}>{title}</h3>
        </header>
        <div className={s.body}>{children}</div>
      </article>
    </li>
  );
}

/** Episode 3. Five artefacts on a draggable timeline; each card is the thing itself, drawn small. */
export function Deliverables({ now }: { now: Date }) {
  const d = deliverables(now);
  return (
    <Section
      id="deliverables"
      tone="coral"
      layout="poster"
      photo={{ src: "/projects/editorial/parcel.webp", position: "50% 62%" }}
      wipe="diag"
      bones={[
        [3, 2, "01 · reply"],
        [3, 2, "02 · scope"],
        [3, 2, "03 · engineers"],
        [3, 2, "04 · update"],
      ]}
      index="03"
      eyebrow="What you get"
      title="What you receive, and when"
      lede="Everything is written down. Each card shows what a document contains and when it reaches you."
    >
      <InView>
        <Timeline label="Timeline of what you receive" hint="Illustrations. Drag or scroll.">
          <ol className={s.track}>
            <Stop i={0} id="reply" when={d.reply.when} title={d.reply.title}>
              {d.reply.parts.map((part, i) => (
                <div key={part} className={s.block}>
                  <p className={s.label}>{part}</p>
                  <Lines w={[[92, 64], [86, 72], [78, 40]][i]} />
                </div>
              ))}
              <footer className={s.foot}>
                <span>{d.reply.foot}</span>
                <span className={s.chipMint}>{d.reply.price}</span>
              </footer>
            </Stop>

            <Stop i={1} id="scope" when={d.scope.when} title={d.scope.title}>
              <p className={s.versions}>
                {d.scope.versions.map((version, i) => (
                  <span key={version} data-on={i === d.scope.versions.length - 1 || undefined}>
                    {version}
                  </span>
                ))}
                <em>Locked</em>
              </p>
              <div className={s.block}>
                <p className={s.label}>{d.scope.rows[0]}</p>
                <span className={s.checks} aria-hidden="true">
                  <Tick />
                  <Lines w={[82]} />
                  <Tick />
                  <Lines w={[64]} />
                </span>
              </div>
              <div className={s.block}>
                <p className={s.label}>{d.scope.rows[1]}</p>
                <Lines w={[56]} />
              </div>
              <p className={s.diff}>
                <b aria-hidden="true">+</b>
                {d.scope.change}
              </p>
              <footer className={s.foot}>
                <span>
                  {d.scope.foot}
                  <small>{d.scope.fixed}</small>
                </span>
                <span className={s.amount}>
                  {d.scope.was ? <s>{d.scope.was}</s> : null}
                  <b>{d.scope.price}</b>
                </span>
              </footer>
            </Stop>

            <Stop i={2} id="people" when={d.people.when} title={d.people.title}>
              {[58, 46].map((width, i) => (
                <div key={width} className={s.person}>
                  <svg viewBox="0 0 32 32" aria-hidden="true">
                    <circle cx="16" cy="16" r="15.5" />
                    <path d="M16 16.5a4.5 4.5 0 100-9 4.5 4.5 0 000 9zM7.5 25c1.6-6 15.4-6 17 0" />
                  </svg>
                  <Lines w={[width, width - 18]} />
                  {i === 0 ? <span className={s.chipLine}>{d.people.profile}</span> : null}
                </div>
              ))}
              <p className={s.quote}>{d.people.line}</p>
              <footer className={s.foot}>
                <span>{d.people.credential}</span>
                <span className={s.count}>{d.people.count} profiles</span>
              </footer>
            </Stop>

            <Stop i={3} id="updates" when={d.updates.when} title={d.updates.title}>
              <p className={s.week}>Week 1</p>
              <span className={s.days} aria-hidden="true">
                {Array.from({ length: 10 }, (_, i) => (
                  <i key={i} data-done={i < 5 || undefined} />
                ))}
              </span>
              <ul className={s.findings}>
                {d.updates.findings.map((finding, i) => (
                  <li key={finding.state}>
                    <Lines w={[[88], [70], [52]][i]} />
                    {finding.note ? <small>{finding.note}</small> : null}
                    <span data-tone={finding.tone}>{finding.state}</span>
                  </li>
                ))}
              </ul>
              <footer className={s.foot}>
                <span className={s.footNote}>{d.updates.line}</span>
              </footer>
            </Stop>

            <Stop i={4} id="handover" when={d.handover.when} title={d.handover.title}>
              <dl className={s.rows}>
                {d.handover.rows.map((row) => (
                  <div key={row.item}>
                    <dt>{row.item}</dt>
                    <dd>
                      {row.state}
                      <Tick />
                    </dd>
                  </div>
                ))}
              </dl>
              <footer className={s.foot}>
                <span className={s.footNote}>{d.handover.line}</span>
                <span className={s.chipMint}>{d.handover.ip}</span>
              </footer>
            </Stop>
          </ol>
        </Timeline>
        <p className={s.more}>
          <QuietLink href={d.link.href}>{d.link.label}</QuietLink>
        </p>
      </InView>
    </Section>
  );
}
