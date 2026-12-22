import "@/app/pulse-start.css";
import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { MissionBuilder } from "@/components/start/MissionBuilder";

export const metadata: Metadata = buildMetadata({
  title: "Start a project",
  description:
    "Six short questions, no account. You get a written brief: the closest engagement, the engineers named on it and the published price, before you talk to anyone.",
  path: "/start",
});

type Props = { searchParams: Promise<{ mission?: string }> };

export default async function StartPage({ searchParams }: Props) {
  const { mission } = await searchParams;

  return (
    <div className="bp-page sp-page">
      <section className="bp-shell sp-top" aria-labelledby="start-heading">
        <div>
          <h1 id="start-heading" className="bp-page-title sp-title">
            Start a project
          </h1>
          <p className="bp-lede sp-lede">
            Six short questions. Your brief builds as you answer: the closest
            engagement, who would take it and the published price. Then a person reads it.
          </p>
        </div>
        <ul className="sp-promises">
          <li>About four minutes</li>
          <li>No account</li>
          <li>Nothing is sent until you ask</li>
        </ul>
      </section>

      <section className="bp-shell sp-stage" aria-label="Project brief builder">
        <MissionBuilder initialMission={mission} />
      </section>

      <section className="bp-shell sp-foot" aria-label="Other ways to start">
        <div className="sp-foot-card">
          <div>
            <p className="sp-foot-title">Rather write it in your own words?</p>
            <p className="sp-foot-text">
              The Read is free. You describe the situation, and a named engineer writes back within
              one business day.
            </p>
          </div>
          <Link href="/read" className="bp-btn bp-btn-quiet">
            Get my free read
          </Link>
        </div>
      </section>
    </div>
  );
}
