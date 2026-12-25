import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getProject } from "@/content/projects";
import { metadataFor, seoCopy } from "@/content/seo-copy";
import { getSpecialist } from "@/content/specialists";
import Image from "next/image";
import { resolveOrigin } from "@/lib/intake/origin";
import { needs } from "@/content/capabilities";
import { Call } from "@/components/pulse/landing4/Call";
import { Cost } from "@/components/pulse/landing4/Cost";
import {
  costOptions,
  faces as team,
  goalFor,
  graphCast,
  graphNeeds,
  headlineFor,
  needFor,
  offerLine,
  proof,
  steps,
  studyCount,
} from "@/components/pulse/landing4/data";
import { People } from "@/components/pulse/landing4/People";
import { Proof } from "@/components/pulse/landing4/Proof";
import { Steps } from "@/components/pulse/landing4/Steps";
import { Sticky } from "@/components/pulse/landing4/Sticky";
import { projectArtwork } from "@/components/pulse/projectArtwork";
import { Hero } from "@/components/pulse/landing4/Hero";
import l from "@/components/pulse/landing4/l4.module.css";
import { Portrait } from "@/components/pulse/Portrait";
import { ProjectCover } from "@/components/pulse/Poster";

export const metadata: Metadata = metadataFor("/");

type Query = Promise<{ [key: string]: string | string[] | undefined }>;
const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined);

/* Everything that waits for a reveal is shown at once when scripts are off. */
const withoutScripts = `[data-rv]{opacity:1!important;transform:none!important}`;

export default async function PreviewHome({ searchParams }: { searchParams: Query }) {
  const query = await searchParams;
  const goal = one(query.goal);
  const need = one(query.need);
  const now = new Date();
  const hero = headlineFor(goal, need);
  const graph = graphNeeds(now);
  const cast = graphCast(graph);
  const faces: Record<string, ReactNode> = Object.fromEntries(
    cast.people.map((person) => [person.id, <Portrait key={person.id} person={getSpecialist(person.id)} sizes="140px" />]),
  );
  const covers: Record<string, ReactNode> = Object.fromEntries(
    cast.projects.map((item) => {
      const project = getProject(item.id);
      const art = projectArtwork(project);
      return [
        item.id,
        art.editorial && art.src ? (
          <Image key={item.id} src={art.src} alt="" width={640} height={404} style={{ objectFit: "cover" }} />
        ) : (
          <ProjectCover key={item.id} project={project} />
        ),
      ];
    }),
  );
  const chosen = needFor(goal, need);
  const origin = resolveOrigin({
    person: one(query.person),
    project: one(query.project),
    capability: one(query.capability),
    mission: one(query.mission),
  })?.origin;

  return (
    <div className={l.page}>
      <noscript>
        <style>{withoutScripts}</style>
      </noscript>
      <Hero
        lines={hero.lines}
        sentence={hero.sentence}
        phrase={seoCopy["/"].h1}
        needs={graph}
        initial={chosen}
        cast={cast}
        faces={faces}
        covers={covers}
      />
      <Proof studies={proof} count={studyCount} />
      <Steps steps={steps} />
      <Cost options={costOptions(now)} offer={offerLine(now)} />
      <People people={team} />
      <Call
        goal={goalFor(goal, need)}
        need={chosen}
        origin={{ ...origin, capability: origin?.capability ?? needs.find((item) => item.id === chosen)?.capability }}
      />
      <Sticky />
    </div>
  );
}
