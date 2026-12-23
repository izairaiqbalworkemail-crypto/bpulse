import "@/app/pulse-contact.css";
import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { resolveOrigin } from "@/lib/intake/origin";
import { ProjectNote } from "@/components/pulse/contact/ProjectNote";
import { stages, timings } from "@/components/start/builder-logic";
import { brand } from "@/config/brand";
import { addressLine } from "@/config/site";
import { aboutWhere } from "@/content/about";
import { mailHost, studioAddresses } from "@/content/addresses";
import { BUDGET_BANDS } from "@/content/budgets";
import { pageFrame } from "@/content/platform";
import { getSpecialist, specialists } from "@/content/specialists";

export const metadata: Metadata = buildMetadata({
  title: "Contact",
  description: pageFrame.contact,
  path: "/contact",
});

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ContactPage({ searchParams }: Props) {
  const referral = resolveOrigin(await searchParams);
  const utc = aboutWhere.find((row) => row.fact.startsWith("UTC"));
  const people = specialists.filter((person) => person.email);

  return (
    <div className="bp-page bpk">
      <div className="bp-shell">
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

      <section className="bp-shell bpk-book" aria-labelledby="bpk-book-title">
        <div className="bp-head">
          <h2 id="bpk-book-title" className="bpp-h2">
            Every address we publish
          </h2>
          <p className="bp-lede">
            No routing rules and no ticket numbers. Each address below is a real inbox read by a
            person, and the label says what it is for.
          </p>
        </div>

        <ul className="bpk-book-list">
          {studioAddresses.map((address) => (
            <li key={address.email}>
              <a href={`mailto:${address.email}`}>{address.email}</a>
              <span>{address.label}</span>
              <p>{address.note}</p>
            </li>
          ))}
        </ul>

        {people.length > 0 ? (
          <>
            <h3 className="bpk-book-sub">Write to a person</h3>
            <p className="bp-lede">
              A studio address that reaches one person directly. Where an engineer does not
              publish one, their profile routes through the studio inbox.
            </p>
            <ul className="bpk-book-list">
              {people.map((person) => (
                <li key={person.id}>
                  <a href={`mailto:${person.email}`}>{person.email}</a>
                  <span>{person.name}</span>
                  <p>{person.role}</p>
                </li>
              ))}
            </ul>
          </>
        ) : null}

        <p className="bpk-book-host">
          Mail is hosted by <span>{mailHost}</span>.
        </p>
      </section>
    </div>
  );
}