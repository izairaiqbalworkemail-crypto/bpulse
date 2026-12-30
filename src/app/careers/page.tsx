import type { Metadata } from "next";
import { RoleChoice } from "@/components/pulse/careers5/Apply";
import {
  ApplySection,
  Hero,
  HowWeWork,
  Process,
  Roles,
  Team,
} from "@/components/pulse/careers5/Sections";
import s from "@/components/pulse/careers5/c5.module.css";
import { Page } from "@/components/pulse/landing5/Shell";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { listOpenings } from "@/lib/careers/registry";
import { TrackOnMount } from "@/components/analytics/TrackOnMount";

export const metadata: Metadata = metadataFor("/careers");

// Reads the roles table, as the live page does.
export const dynamic = "force-dynamic";

/* Every step of the process is shown when scripts are off. */
const withoutScripts = `[data-c5-panel]{display:block!important}`;

export default async function CareersPage() {
  const roles = await listOpenings()
    .then((rows) => rows.filter((role) => role.status !== "closed"))
    .catch(() => null);
  const open = roles?.filter((role) => role.status === "open") ?? [];
  const copy = seoCopy["/careers"];

  return (
    <Page>
      <TrackOnMount event="careers.started" props={{ surface: "careers" }} />
      <noscript>
        <style>{withoutScripts}</style>
      </noscript>
      <div className={s.body}>
        <RoleChoice initial={open[0]?.id ?? ""}>
          <Hero
            title={copy.h1}
            sentence={copy.intro}
            open={open.length > 0}
            loaded={roles !== null}
          />
          <Roles roles={roles} />
          <HowWeWork />
          <Team />
          <Process open={open.length > 0} />
          {roles && open.length > 0 ? <ApplySection roles={roles} /> : null}
        </RoleChoice>
      </div>
    </Page>
  );
}
