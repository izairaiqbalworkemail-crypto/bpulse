import Link from "next/link";
import type { ReactNode } from "react";
import { brand } from "@/config/brand";
import { bookingUrl } from "@/content/booking";
import { findProject } from "@/content/projects";
import { seoCopy } from "@/content/seo-copy";
import { findSpecialist } from "@/content/specialists";
import type { Referral } from "@/lib/intake/origin";
import { Portrait } from "@/components/pulse/Portrait";
import { ProjectIllustration } from "@/components/pulse/work/ProjectIllustration";
import { Icon } from "./icons";
import { StartFlow } from "./StartFlow";
import s from "./s3.module.css";

/* Without scripts the conversation cannot run, so it is not shown at all. */
const withoutScripts = `[data-s3-stage]{display:none!important}`;

/**
 * Start a project, v3. The conversation is `StartFlow`; this file adds the
 * referral artwork, direct contact options and common questions.
 */
export function StartPage({ referral }: { referral?: Referral }) {
  const query = referral ? `?${new URLSearchParams(referral.origin)}` : "";
  const callHref = bookingUrl ?? `/contact${query}`;
  const project = referral?.origin.project ? findProject(referral.origin.project) : undefined;
  const person = referral?.origin.person ? findSpecialist(referral.origin.person) : undefined;
  const faq = seoCopy["/start"].faq ?? [];

  /* The designed cover, never a product screenshot. */
  let art: ReactNode = null;
  if (project) art = <ProjectIllustration project={project} />;
  else if (person) art = <Portrait person={person} sizes="60px" />;

  const routes = (
    <nav aria-label="Other ways to start">
      <h2 className={s.routesTitle}>
        Prefer to talk?
      </h2>
      <a href={callHref} className={s.route}>
        <span>
          <Icon name="call" />
        </span>
        Book a call <i aria-hidden="true">→</i>
      </a>
      <Link href={`/read${query}`} className={s.route}>
        <span>
          <Icon name="doc" />
        </span>
        Get a free review <i aria-hidden="true">→</i>
      </Link>
      {bookingUrl ? (
        <Link href={`/contact${query}`} className={s.route}>
          <span>
            <Icon name="mail" />
          </span>
          Write a note <i aria-hidden="true">→</i>
        </Link>
      ) : null}
      <a href={`mailto:${brand.contact.email}`} className={s.route}>
        <span>
          <Icon name="mail" />
        </span>
        {brand.contact.email} <i aria-hidden="true">→</i>
      </a>
    </nav>
  );

  return (
    <div className={`bp-page ${s.page}`}>
      <noscript>
        <style>{withoutScripts}</style>
        <div className={`${s.wrap} ${s.noscript}`}>
          <p className={s.noscriptTitle} role="heading" aria-level={1}>
            Start a project
          </p>
          <p>The guided brief needs JavaScript. These routes reach the studio without it.</p>
        </div>
      </noscript>

      <StartFlow key={query} referral={referral} callHref={callHref} contextArt={art} />

      <div className={`${s.wrap} ${s.below}`}>
        {routes}
        <section className={s.faq} aria-labelledby="s3-faq">
          <h2 id="s3-faq" className={s.faqTitle}>
            Before you send
          </h2>
          {faq.map((item) => (
            <details key={item.question}>
              <summary>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </section>
      </div>
    </div>
  );
}
