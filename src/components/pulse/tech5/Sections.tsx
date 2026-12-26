import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { Portrait } from "../Portrait";
import { ProjectCover } from "../Poster";
import {
  actions,
  combos,
  layerPeople,
  layers,
  matrix,
  projectKind,
  stats,
  unpublishedCount,
} from "./data";
import { Reveal } from "./Reveal";
import s from "./t5.module.css";

const FIRST = 6;

const Arrow = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3 8h10m-4-4 4 4-4 4" />
  </svg>
);

export function Actions() {
  const { primary, secondary } = actions;
  return (
    <div className={s.actions}>
      <Link href={primary.href} className={s.primary}>
        {primary.label}
        <Arrow />
      </Link>
      {secondary.external ? (
        <a href={secondary.href} className={s.secondary} rel="noopener">
          {secondary.label}
        </a>
      ) : (
        <Link href={secondary.href} className={s.secondary}>
          {secondary.label}
        </Link>
      )}
    </div>
  );
}

/* ── Proven combinations ────────────────────────────────────────────────── */

function Tech({ name, href, quiet }: { name: string; href?: string; quiet?: boolean }) {
  const cls = quiet ? `${s.tech} ${s.techQuiet}` : s.tech;
  return href ? (
    <Link href={href} className={cls}>
      <BrandMark name={name} size={20} />
      {name}
    </Link>
  ) : (
    <span className={cls}>
      <BrandMark name={name} size={20} />
      {name}
    </span>
  );
}

export function Combos() {
  return (
    <section className={s.band} aria-labelledby="combos">
      <div className={s.shell}>
        <header className={s.head}>
          <h2 id="combos">Stacks we have worked in together</h2>
          <p>Named together on the most project records.</p>
        </header>
        <ul className={s.combos}>
          {combos.map((combo) => (
            <li key={combo.core.map((c) => c.name).join("+")} className={s.combo}>
              <div className={s.comboTop}>
                <b>{combo.projects.length}</b>
                <span>project records</span>
              </div>
              <div className={s.wiring}>
                <div className={s.core}>
                  {combo.core.map((tech, i) => (
                    <span key={tech.name}>
                      {i > 0 && <i aria-hidden="true" />}
                      <Tech {...tech} />
                    </span>
                  ))}
                </div>
                {combo.also.length > 0 && (
                  <div className={s.also}>
                    <span>Often with</span>
                    {combo.also.map((tech) => (
                      <Tech key={tech.name} {...tech} quiet />
                    ))}
                  </div>
                )}
              </div>
              <ul className={s.records}>
                {combo.projects.slice(0, 2).map((project) => (
                  <li key={project.id}>
                    <Link href={`/work/${project.id}`}>
                      <span className={s.thumb}>
                        <ProjectCover project={project} />
                      </span>
                      <span className={s.recordName}>{project.name}</span>
                      <span
                        className={s.kind}
                        data-kind={project.kind === "practice" ? "study" : "studio"}
                      >
                        {projectKind(project)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              {combo.more && (
                <Link href={combo.more.href} className={s.moreLink}>
                  {combo.more.label}
                  <Arrow />
                </Link>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ── Who works in what ──────────────────────────────────────────────────── */

export function People() {
  return (
    <section className={`${s.band} ${s.white}`} aria-labelledby="people">
      <div className={`${s.shell} ${s.split}`}>
        <header className={s.head}>
          <h2 id="people">Who works in what</h2>
          <p>
            A mark means the specialist lists a technology in that layer.
          </p>
          <Link href="/team" className={s.moreLink}>
            Meet all {stats.people} people
            <Arrow />
          </Link>
        </header>
        <Reveal label={`Show all ${matrix.length}`}>
          <table className={s.matrix}>
            <thead>
              <tr>
                <th scope="col">
                  <span className="bp-sr">Specialist</span>
                </th>
                {layers.map((layer, i) => (
                  <th key={layer} scope="col">
                    <span>{layer}</span>
                    <i>{layerPeople[i]}</i>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrix.map(({ person, cells }, row) => (
                <tr key={person.id} data-extra={row >= FIRST || undefined}>
                  <th scope="row">
                    <Link href={`/team/${person.id}`}>
                      <Portrait person={person} sizes="40px" className={s.face} />
                      <span>
                        <b>{person.name}</b>
                        <i>{person.role}</i>
                      </span>
                    </Link>
                  </th>
                  {cells.map((cell, i) => (
                    <td
                      key={layers[i]}
                      data-on={cell.length > 0 || undefined}
                      title={cell.length > 0 ? cell.join(", ") : undefined}
                    >
                      <i aria-hidden="true" />
                      <span className="bp-sr">
                        {cell.length > 0 ? cell.join(", ") : "None listed"}
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Reveal>
      </div>
    </section>
  );
}

/* ── If your stack is not here ──────────────────────────────────────────── */

export function Closing() {
  return (
    <section className={`${s.band} ${s.tint}`} aria-labelledby="new-title" id="new">
      <div className={`${s.shell} ${s.closing}`}>
        <div>
          <h2 id="new-title">If your stack is not here</h2>
          <p>
            We hold no record of it, and will not claim one. Send what you run:
            a senior engineer replies in writing within one business day.
          </p>
          <Actions />
        </div>
        <ol className={s.path} aria-label="What happens">
          <li>
            <b>You send the stack</b>
            <span>No repository needed.</span>
          </li>
          <li>
            <b>An engineer reads it</b>
            <span>Free. One business day.</span>
          </li>
          <li>
            <b>You get it in writing</b>
            <span>No call, no pitch.</span>
          </li>
        </ol>
        <p className={s.closingNote}>
          {unpublishedCount} more technologies appear on fewer records.{" "}
          <a href="#stack">Search them</a>
        </p>
      </div>
    </section>
  );
}
