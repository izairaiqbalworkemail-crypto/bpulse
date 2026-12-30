import Link from "next/link";
import { TrackOnMount } from "@/components/analytics/TrackOnMount";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { getSpecialist, affiliationOf } from "@/content/specialists";
import { listOpenings } from "@/lib/careers/registry";
import { rolePath, statuses } from "@/lib/careers/roles";
import { Work, Culture, Process, Invitation } from "@/components/careers/Story";
import { Portraits } from "@/components/careers/Portraits";
import s from "@/components/careers/talent.module.css";
export const metadata = metadataFor("/careers");
export const dynamic = "force-dynamic";

export default async function Careers() {
  const roles = await listOpenings().catch(() => null);
  const available = roles?.filter((r) => r.status === "open") ?? [];
  const people = ["aneeb", "madiha", "hamza", "fizza"].flatMap((id) => {
    const person = getSpecialist(id);
    return person.photo
      ? [
          {
            id,
            name: person.name,
            photo: person.photo,
            connection: affiliationOf(person),
          },
        ]
      : [];
  });
  return (
    <div className={s.page}>
      <TrackOnMount event="careers.started" props={{ surface: "careers" }} />
      <header className={s.hero}>
        <div className={s.wrap}>
          <div className={s.lead}>
            <div className={s.imprint}>Careers at Breakthrough Pulse</div>
            <h1>
              Built by <em>people.</em>
            </h1>
            <p>{seoCopy["/careers"].intro}</p>
            <a className={s.primary} href="#roles">
              {available.length ? "Explore open roles" : "Explore roles"}{" "}
              <span aria-hidden="true">↘</span>
            </a>
          </div>
          {people.length > 0 && <Portraits people={people} />}
        </div>
      </header>
      <section id="roles" className={s.roles}>
        <div className={s.wrap}>
          <div className={s.inline}>
            <h2>Openings</h2>
            <Link
              prefetch={false}
              className={s.text}
              href="/careers/application"
            >
              Check my application ↗
            </Link>
          </div>
          {!roles ? (
            <p>
              We can’t load positions right now. Please try again or email{" "}
              <a className={s.text} href="mailto:hr@bpulse.dev">
                hr@bpulse.dev
              </a>
              .
            </p>
          ) : (
            !available.length && <p>We’re currently between openings.</p>
          )}
          {roles
            ?.filter((r) => r.status !== "closed")
            .map((r) => (
              <a
                className={s.role}
                href={rolePath(r)}
                key={r.id}
                data-open={r.status === "open"}
              >
                <small>{statuses[r.status as keyof typeof statuses]}</small>
                <h3>{r.title}</h3>
                <div>
                  {r.pod}
                  <br />
                  {r.location}
                </div>
                <strong>{r.band.replace("-", " – ")}</strong>
                <span aria-hidden="true">↗</span>
              </a>
            ))}
        </div>
      </section>
      <Work />
      <Culture />
      <Process />
      {available.length === 1 ? (
        <Invitation role={available[0]} />
      ) : (
        <div className={s.wrap} id="apply">
          <a className={s.primary} href="#roles">
            Choose a role ↑
          </a>
        </div>
      )}
    </div>
  );
}
