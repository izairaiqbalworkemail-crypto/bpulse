import Image from "next/image";
import Link from "next/link";
import { offerForCapability } from "@/content/capabilities";
import { technologyHref } from "@/content/knowledge";
import { ladder } from "@/content/ladder";
import { activeOffer, offerEndLabel, offerPrice } from "@/content/launch-offer";
import { projectStatusLabel, type ProjectEntry } from "@/content/projects";
import type { Specialist } from "@/content/types";
import { Portrait } from "../Portrait";
import { ProjectCover } from "../Poster";
import s from "./w3.module.css";

/** Preview addresses. On promotion these become /work and /missions. */
export const WORK = "/work";
export const workHref = (id: string) => `${WORK}/${id}`;
export const capabilityHref = (id: string) => `/missions/${id}`;

export const kindLabel = (p: ProjectEntry) =>
  p.kind === "studio"
    ? `Studio product · ${projectStatusLabel[p.status]}`
    : projectStatusLabel[p.status];

export function Arrow() {
  return (
    <span className="bp-btn-arrow" aria-hidden="true">
      →
    </span>
  );
}

/** A real capture inside browser chrome drawn in code. */
export function Frame({
  host,
  src,
  alt,
  sizes,
  lead = false,
  light = false,
  className,
}: {
  host: string;
  src: string;
  alt: string;
  sizes: string;
  lead?: boolean;
  light?: boolean;
  className?: string;
}) {
  return (
    <span className={[s.frame, light ? s.frameLight : "", className ?? ""].join(" ").trim()}>
      <span className={s.frameBar} aria-hidden="true">
        <i />
        <i />
        <i />
        <b>{host}</b>
      </span>
      <Image
        src={src}
        alt={alt}
        width={1440}
        height={900}
        sizes={sizes}
        preload={lead}
        fetchPriority={lead ? "high" : undefined}
        loading={lead ? "eager" : "lazy"}
      />
    </span>
  );
}

export function Phone({ src, alt, className }: { src: string; alt: string; className?: string }) {
  return (
    <span className={className ? `${s.phone} ${className}` : s.phone}>
      <span>
        <Image src={src} alt={alt} width={780} height={1688} sizes="(max-width: 900px) 20vw, 160px" />
      </span>
    </span>
  );
}

/** A project as a large cover with its kind, name and one line. */
export function WorkCard({ project, big = false }: { project: ProjectEntry; big?: boolean }) {
  const studio = project.kind === "studio";
  return (
    <Link href={workHref(project.id)} className={big ? `${s.card} ${s.cardBig}` : s.card} data-rv>
      <span className={s.cardArt}>
        <ProjectCover project={project} />
      </span>
      <span className={studio ? `${s.cardKind} ${s.cardKindLive}` : s.cardKind}>{kindLabel(project)}</span>
      <span className={s.cardName}>
        {project.name}
        <i aria-hidden="true">↗</i>
      </span>
      <span className={s.cardLine}>{project.scope}</span>
    </Link>
  );
}

/** Technologies as chips; a tag with its own page links to it. */
export function TechChips({ names, light = false }: { names: string[]; light?: boolean }) {
  return (
    <span className={light ? `${s.chips} ${s.chipsLight}` : s.chips}>
      {names.map((name) => {
        const href = technologyHref(name);
        return href ? (
          <Link key={name} href={href} className={s.chip}>
            {name}
          </Link>
        ) : (
          <span key={name} className={s.chip}>
            {name}
          </span>
        );
      })}
    </span>
  );
}

/** One person: the real portrait, the name, and why they are shown here. */
export function PersonCard({
  person,
  line,
  credited = false,
}: {
  person: Specialist;
  line: string;
  credited?: boolean;
}) {
  return (
    <Link href={`/team/${person.id}`} className={s.person} data-rv>
      <Portrait person={person} sizes="(max-width: 640px) 50vw, 320px" className={s.face} />
      <span className={credited ? `${s.personTag} ${s.personTagCredit}` : s.personTag}>
        {credited ? "Credited on this project" : "Relevant specialist"}
      </span>
      <span className={s.personName}>
        {person.name}
        <i aria-hidden="true">↗</i>
      </span>
      <span className={s.personLine}>{line}</span>
    </Link>
  );
}

/**
 * The conversion block: the starting engagement for this kind of work, its
 * published price, the launch offer while it runs, and the one action.
 */
export function Build({
  capabilityId,
  title,
  lede,
  href,
  action,
}: {
  capabilityId: string;
  title: string;
  lede: string;
  href: string;
  action: string;
}) {
  const rung = offerForCapability(capabilityId);
  const offer = activeOffer();
  const price = offerPrice(rung.id);
  const read = ladder[0];
  const shown = price ? price.offer : rung.price;
  return (
    <div className={s.build} data-rv>
      <div className={s.buildText}>
        <p className={s.eyebrow}>Start here</p>
        <h2 className={s.buildTitle}>{title}</h2>
        <p className={s.buildLede}>{lede}</p>
      </div>
      <div className={s.ticket}>
        <div className={s.ticketTop}>
          <Link href={rung.href} className={s.ticketName}>
            {rung.name}
          </Link>
          <span className={s.ticketMeter}>{rung.meter}</span>
        </div>
        <p className={shown.length > 9 ? `${s.price} ${s.priceRange}` : s.price}>
          <span>{shown}</span>
          {price ? (
            <s>
              <span className="bp-sr">Published price </span>
              {price.original}
            </s>
          ) : null}
        </p>
        {offer && price ? (
          <p className={s.offerTag}>
            Launch offer · {offer.percent}% off until {offerEndLabel()}
          </p>
        ) : null}
        <p className={s.ticketBody}>{rung.body}</p>
        <Link href={href} className={`bp-btn bp-btn-pulse ${s.btn}`}>
          {action} <Arrow />
        </Link>
        <Link href={read.href} className={s.ticketFree}>
          Not ready to buy? <b>{read.name}</b> is {read.price.toLowerCase()}, back in {read.meter.toLowerCase()}.
        </Link>
      </div>
    </div>
  );
}

/** Slim persistent action on a phone. */
export function StickyBar({
  label,
  sub,
  href,
  action,
}: {
  label: string;
  sub?: string;
  href: string;
  action: string;
}) {
  return (
    <div className={s.bar}>
      <span>
        {label}
        {sub ? <small>{sub}</small> : null}
      </span>
      <Link href={href} className="bp-btn bp-btn-pulse">
        {action}
      </Link>
    </div>
  );
}
