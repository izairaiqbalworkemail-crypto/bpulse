import { Trail } from "@/components/Trail";
import Link from "next/link";
import { notFound } from "next/navigation";
import { findOpening } from "@/lib/careers/registry";
import {
  description,
  jobPosting,
  rolePath,
  statuses,
} from "@/lib/careers/roles";
import { buildMetadata } from "@/lib/seo";
import { Process, ApplySection } from "@/components/pulse/careers5/Sections";
import { Page, Wrap, Section, shell } from "@/components/pulse/landing5/Shell";
import s from "@/components/pulse/careers5/c5.module.css";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const role = await findOpening((await params).slug);
  if (!role) notFound();
  return buildMetadata({
    title: role.title + " | Careers",
    path: rolePath(role),
    image: rolePath(role) + "/opengraph-image",
    robots: role.status === "open" ? undefined : "noindex, follow",
    description: [
      role.title,
      role.location,
      role.band,
      statuses[role.status as keyof typeof statuses],
      "See the work, hiring process and application details at Breakthrough Pulse.",
    ].join(" · "),
  });
}
export default async function Opening({ params }: Props) {
  const r = await findOpening((await params).slug);
  if (!r) notFound();
  const p = r.profile,
    open = r.status === "open",
    job = jobPosting(r);
  const facts = [
    ["Department", r.pod],
    ["Location", r.location],
    ["Pay", r.band.replace("-", " – ")],
    ["Hours", p.hours],
    ["Hiring in", p.country],
    ["Engagement", p.employment?.replaceAll("_", " ").toLowerCase()],
    ["Level", p.seniority],
    ["Published", p.published],
    ["Closes", p.closes],
    ["Reference", r.id],
  ];
  return (
    <Page>
      <noscript>
        <style>{"[data-c5-panel]{display:block!important}"}</style>
      </noscript>
      <div className={s.body}>
        {job && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(job).replaceAll("<", "\\u003c"),
            }}
          />
        )}

        <header className={s.hero}>
          <Wrap grid className={s.heroGrid}>
            <div className={s.copy}>
              <Trail
                path={rolePath(r)}
                items={[
                  { name: "Careers", href: "/careers" },
                  { name: r.title },
                ]}
              />
              <p className={s.kicker}>
                <i data-open={open || undefined} aria-hidden="true" />
                {statuses[r.status as keyof typeof statuses]}
              </p>
              <h1 className={s.jobTitle}>{r.title}</h1>
              <p className={s.sentence}>
                {open && r.id === "fd-001"
                  ? "Sometimes a product works in a demo and falls apart on release day. Your job is to find out why and get the fix into people’s hands."
                  : r.status === "pipeline"
                    ? "We’re planning this position. Applications haven’t opened yet."
                    : !open
                      ? "We’re not taking applications for this role right now."
                      : r.summary}
              </p>

              <div className={s.actions}>
                {open ? (
                  <a className={shell.btn + " " + shell.primary} href="#apply">
                    Apply for this role
                  </a>
                ) : (
                  <Link
                    className={shell.btn + " " + shell.primary}
                    href="/careers#roles"
                  >
                    See other roles
                  </Link>
                )}
                <Link
                  prefetch={false}
                  className={shell.btn + " " + shell.secondary}
                  href="/careers/application"
                >
                  Check my application
                </Link>
              </div>
            </div>
            <div className={s.visual}>
              <div className={s.form}>
                <div className={s.formHead}>
                  Role details <b>Breakthrough Pulse</b>
                </div>
                <dl className={s.jobFacts}>
                  {facts.map(
                    ([label, value]) =>
                      value && (
                        <div key={label}>
                          <dt>{label}</dt>
                          <dd>{value}</dd>
                        </div>
                      )
                  )}
                </dl>
              </div>
            </div>
          </Wrap>
        </header>
        {open && (
          <>
            <Section
              id="work"
              index="01"
              eyebrow="The role"
              title="What you’ll work on"
            >
              <ul className={s.work}>
                {description(r).map(([heading, text]) => (
                  <li className={s.jobItem} key={heading}>
                    <h3>{heading}</h3>
                    <p>{text}</p>
                  </li>
                ))}
              </ul>
              <p className={s.workLink}>
                <Link href="/work">Explore engineering studies →</Link>
              </p>
            </Section>
            <Process index="02" />
            <ApplySection roles={[r]} index="03" />
          </>
        )}
      </div>
    </Page>
  );
}
