import Link from "next/link";
import { type Capability, offerForCapability } from "@/content/capabilities";
import { getSpecialist } from "@/content/specialists";
import { getProject } from "@/content/projects";
import { missionBySlug } from "@/content/missions";
import { brand } from "@/config/brand";
import { BreadcrumbJsonLd, ServiceJsonLd } from "@/lib/JsonLd";
import { Portrait } from "../Portrait";
import { StudyLink, WorkCta } from "../work/parts";
import { ProjectCover } from "../Poster";
import "@/app/pulse-explorer.css";

export function CapabilityPage({ cap }: { cap: Capability }) {
  const offer = offerForCapability(cap.id);
  const mission = missionBySlug(cap.mission);
  const focus = getProject(cap.focus);
  const query = "?capability=" + cap.id;
  return (
    <article className="bp-page capability-page">
      <BreadcrumbJsonLd
        items={[
          { name: "Capabilities", url: brand.url + "/missions" },
          { name: cap.need, url: brand.url + cap.href },
        ]}
      />
      <ServiceJsonLd
        name={cap.need}
        description={cap.involves}
        price={offer.price.replace(/[$,]/g, "")}
      />
      <div className="bp-shell">
        <header className="capability-top">
          <div>
            <Link href="/missions" className="bp-label">
              ← Capabilities
            </Link>
            <h1 className="bp-page-title">{cap.need}</h1>
            <p className="bp-lede">{cap.involves}</p>
            <div className="bp-chips">
              {cap.practice.map((t) => (
                <span key={t} className="bp-chip">
                  {t}
                </span>
              ))}
            </div>
            <Link href={"/start" + query} className="bp-btn bp-btn-pulse">
              Discuss a project →
            </Link>
          </div>
          <Link href={"/work/" + focus.id} className="discovery-art">
            <ProjectCover project={focus} />
            <span>{focus.name} ↗</span>
          </Link>
        </header>
        <section className="capability-brief">
          <div>
            <h2 className="bp-display">{cap.question}</h2>
            <p className="bp-lede">{cap.handover}</p>
          </div>
          <div>
            <p className="bp-label">Suggested starting point</p>
            <Link href={offer.href + query} className="bp-link">
              {offer.name} · {offer.price}
            </Link>
            <p>{offer.meter}</p>
            {mission && (
              <Link href={`/missions/${mission.slug}`} className="bp-link">
                Related scope · {mission.name}
              </Link>
            )}
          </div>
        </section>
        <div className="capability-main">
          <section>
            <h2>Related work</h2>
            {cap.evidence.map((e) => (
              <StudyLink key={e.slug} project={getProject(e.slug)} />
            ))}
            <Link href={"/work" + query} className="bp-link">
              Filter the catalog →
            </Link>
          </section>
          <aside>
            <h2>Specialist profiles</h2>
            {cap.people.map(getSpecialist).map((person) => (
              <Link
                className="bpd-person"
                key={person.id}
                href={"/team/" + person.id}
              >
                <Portrait person={person} sizes="62px" />
                <span>
                  <strong>{person.name}</strong>
                  {person.role}
                </span>
                ↗
              </Link>
            ))}
            <h2>Technologies</h2>
            <div className="bp-chips">
              {cap.technologies.map((t) => (
                <Link
                  className="bp-chip"
                  key={t}
                  href={`/work${query}&technology=${encodeURIComponent(t)}`}
                >
                  {t}
                </Link>
              ))}
            </div>
          </aside>
        </div>
      </div>
      <WorkCta query={query} />
    </article>
  );
}
