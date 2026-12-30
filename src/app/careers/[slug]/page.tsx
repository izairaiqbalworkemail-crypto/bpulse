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
import { Process, Invitation } from "@/components/careers/Story";
import s from "@/components/careers/talent.module.css";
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
    <div className={s.page}>
      {job && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(job).replaceAll("<", "\\u003c"),
          }}
        />
      )}
      <div className={s.detail}>
        <div className={s.wrap}>
          <Trail
            path={rolePath(r)}
            items={[{ name: "Careers", href: "/careers" }, { name: r.title }]}
          />

          <div className={s.imprint}>
            {statuses[r.status as keyof typeof statuses]} / {r.pod}
          </div>
          <h1>{r.title}</h1>
          <p>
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
              <a className={s.primary} href="#apply">
                Apply for this role <span aria-hidden="true">↘</span>
              </a>
            ) : (
              <Link
                prefetch={false}
                className={s.primary}
                href="/careers#roles"
              >
                See other roles <span aria-hidden="true">→</span>
              </Link>
            )}
            <Link
              prefetch={false}
              href="/careers/application"
              className={s.text}
            >
              Check my application ↗
            </Link>
          </div>
          <dl>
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
      {open && (
        <>
          <section className={s.description}>
            <div className={s.wrap}>
              <div className={s.guide}>
                <h2>The work</h2>
                <Link prefetch={false} className={s.text} href="/work">
                  Explore engineering studies ↗
                </Link>
              </div>
              <div>
                {description(r).map(([heading, text]) => (
                  <article key={heading}>
                    <h3>{heading}</h3>
                    <p>{text}</p>
                  </article>
                ))}
              </div>
            </div>
          </section>
          <Process />
          <Invitation role={r} detail />
        </>
      )}
    </div>
  );
}
