import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import "@/app/pulse-people.css";
import { buildMetadata } from "@/lib/seo";
import { directSeo } from "@/content/seo-copy";
import { PageHero } from "@/components/PageHero";
import { BreadcrumbJsonLd } from "@/lib/JsonLd";
import { InView } from "@/components/pulse/InView";
import { DirectDesk } from "@/components/direct/DirectDesk";
import { PersonPreview } from "@/components/pulse/people/PersonCard";
import { brand } from "@/config/brand";
import {
  specialists,
  getSpecialist,
  introductionFor,
} from "@/content/specialists";
import { crewCapability } from "@/content/crew-lines";
import { firstName } from "@/lib/lot-trace";

type PageProps = {
  params: Promise<{ slug: string }>;
};

/** What happens after the button, in the order it happens. */
const STEPS = [
  {
    n: "01",
    title: "You write six answers",
    text: "No account, no call booked. The form saves as you go, so you can stop and come back.",
  },
  {
    n: "02",
    title: "A person reads it",
    text: "The studio reviews your brief and checks availability.",
  },
  {
    n: "03",
    title: "You hear back within one business day",
    text: "The studio replies by email with a suggested next step.",
  },
] as const;

export function generateStaticParams() {
  return specialists.map((person) => ({ slug: person.id }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const person = specialists.find((item) => item.id === slug);
  if (!person) return {};
  const copy = directSeo(person);
  return buildMetadata({
    title: copy.title,
    description: copy.description,
    path: `/direct/${person.id}`,
  });
}

export default async function DirectConversationPage({ params }: PageProps) {
  const { slug } = await params;
  const person = specialists.find((item) => item.id === slug);
  if (!person) notFound();
  const specialist = getSpecialist(slug);
  const first = firstName(specialist.name);

  return (
    <div className="bp-page bpp bpp-direct">
      <BreadcrumbJsonLd
        items={[
          { name: "Direct", url: `${brand.url}/direct` },
          { name: first, url: `${brand.url}/direct/${specialist.id}` },
        ]}
      />
      <PageHero
        kicker={`Direct line · ${crewCapability[specialist.id]}`}
        title={`Enquiry · ${first}.`}
        dek={introductionFor(specialist)}
        hideAction
      />

      <section className="bp-shell bpp-direct-grid">
        <div className="bpp-direct-who">
          <PersonPreview person={specialist} />
        </div>
        <div className="bpp-direct-desk">
          <DirectDesk
            specialistId={specialist.id}
            pageSource={`direct/${specialist.id}`}
          />
          {specialist.email ? (
            <p className="bpp-direct-address">
              Prefer your own inbox? Write to{" "}
              <a href={`mailto:${specialist.email}`}>{specialist.email}</a>.
            </p>
          ) : null}
        </div>
      </section>

      <section
        className="bp-shell bpp-sec bpp-sec-tight"
        aria-labelledby="bpp-focus-title"
      >
        <InView className="bp-head">
          <h2 id="bpp-focus-title" className="bpp-h2">
            What {first} works on
          </h2>
        </InView>
        <ul className="bpp-how">
          {specialist.focus.map((item) => (
            <li key={item} className="bpp-how-step">
              <p className="bpp-how-text">{item}</p>
            </li>
          ))}
        </ul>
        {specialist.stack.length ? (
          <p className="bpp-direct-address">
            Tools in their own stack: {specialist.stack.join(", ")}.
          </p>
        ) : null}
      </section>

      <section
        className="bp-shell bpp-sec bpp-sec-tight"
        aria-labelledby="bpp-how-title"
      >
        <InView className="bp-head">
          <h2 id="bpp-how-title" className="bpp-h2">
            What happens after you press send
          </h2>
        </InView>
        <ol className="bpp-how">
          {STEPS.map((step, i) => (
            <InView
              as="li"
              key={step.n}
              delay={i * 70}
              className="bpp-how-step"
            >
              <span className="bpp-how-n">{step.n}</span>
              <h3 className="bpp-how-title">{step.title}</h3>
              <p className="bpp-how-text">{step.text}</p>
            </InView>
          ))}
        </ol>
      </section>

      <section
        className="bp-shell bpp-end"
        aria-labelledby="bpp-direct-end-title"
      >
        <div className="bpp-end-card">
          <div>
            <h2 id="bpp-direct-end-title" className="bpp-end-title">
              Writing to the wrong person? Every profile has its own line.
            </h2>
            <p>
              Pick the engineer whose work looks like yours. If you are still
              unsure, the match suggests profiles based on your brief.
            </p>
          </div>
          <div className="bpp-end-actions">
            <Link href="/direct" className="bp-btn bp-btn-pulse">
              All {specialists.length} specialists
              <span className="bp-btn-arrow" aria-hidden="true">
                →
              </span>
            </Link>
            <Link href="/match" className="bp-btn bp-btn-quiet">
              Match it against our work
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
