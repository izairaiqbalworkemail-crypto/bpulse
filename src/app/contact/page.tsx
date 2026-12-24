import "@/app/pulse-contact.css";
import type { Metadata } from "next";
import { resolveOrigin } from "@/lib/intake/origin";
import { ProjectNote } from "@/components/pulse/contact/ProjectNote";
import { Portrait } from "@/components/pulse/Portrait";
import { cx } from "@/components/pulse/pricing2/parts";
import p from "@/components/pulse/pricing2/p2.module.css";
import { Envelope } from "@/components/pulse/engage2/art";
import { Block } from "@/components/pulse/engage2/parts";
import s from "@/components/pulse/engage2/e2.module.css";
import { stages, timings } from "@/components/start/builder-logic";
import { brand } from "@/config/brand";
import { addressLine } from "@/config/site";
import { aboutWhere } from "@/content/about";
import { mailHost, studioAddresses } from "@/content/addresses";
import { BUDGET_BANDS } from "@/content/budgets";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { BreadcrumbJsonLd, WebPageJsonLd } from "@/lib/JsonLd";
import { canonicalUrl } from "@/lib/seo";
import { getSpecialist, specialists } from "@/content/specialists";

export const metadata: Metadata = metadataFor("/contact");

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ContactPage({ searchParams }: Props) {
  const referral = resolveOrigin(await searchParams);
  const utc = aboutWhere.find((row) => row.fact.startsWith("UTC"));
  const people = specialists.filter((person) => person.email);

  return (
    <div className="bp-page bpk">
      <BreadcrumbJsonLd items={[{ name: "Contact", url: canonicalUrl("/contact") }]} />
      <WebPageJsonLd
        name={seoCopy["/contact"].h1}
        description={seoCopy["/contact"].description}
        path="/contact"
        type="ContactPage"
      />
      {/* The form, its preview slip, the direct address and the two clocks: unchanged. */}
      <div className={cx("bp-shell", s.root, s.contact)}>
        <ProjectNote
          referral={referral}
          reader={getSpecialist("aneeb")}
          email={brand.contact.email}
          legalName={brand.legalName}
          address={addressLine}
          offset={utc?.fact ?? "UTC+5"}
          offsetNote={utc?.note ?? "Lahore time"}
          stages={stages.map((stage) => stage.label)}
          timings={timings}
          budgets={BUDGET_BANDS}
        />
      </div>

      <div className={cx(p.page, s.root)}>
        <Block
          id="direct"
          ground="mist"
          title={
            <>
              Or write to <em>the right inbox.</em>
            </>
          }
          line="No routing rules, no ticket numbers. A person reads each one."
        >
          <ul className={s.routes}>
            {studioAddresses.map((address) => (
              <li key={address.email}>
                <a href={`mailto:${address.email}`} className={s.route}>
                  <span className={s.routeIcon} aria-hidden="true">
                    <Envelope />
                  </span>
                  <span>
                    <b>{address.label}</b>
                    <span data-note="">{address.note}</span>
                  </span>
                  <span className={s.routeMail}>{address.email}</span>
                </a>
              </li>
            ))}
          </ul>

          {people.length > 0 ? (
            <details className={s.peopleFold}>
              <summary>Write to one person ({people.length})</summary>
              <ul className={s.peopleList}>
                {people.map((person) => (
                  <li key={person.id}>
                    <a href={`mailto:${person.email}`}>
                      <Portrait person={person} sizes="52px" className={s.personFace} />
                      <span>
                        <b>{person.name}</b>
                        <span>{person.email}</span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </details>
          ) : null}

          <p className={s.host}>
            Mail is hosted by <b>{mailHost}</b>.
          </p>
        </Block>
      </div>
    </div>
  );
}
