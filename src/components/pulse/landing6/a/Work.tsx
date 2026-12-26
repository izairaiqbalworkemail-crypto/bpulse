import { projectArtwork } from "../../projectArtwork";
import { Section } from "../Shell";
import { selectedWork } from "./data";
import { Gallery, type Slide } from "./Gallery";

/**
 * Episode 5. Six studies as a gallery of large images, each led by the
 * problem it addresses. On a desktop the gallery holds still while scroll
 * carries it sideways; everywhere else it swipes.
 */
export function Work() {
  const work = selectedWork();
  const slides: Slide[] = work.cards.map(({ project, ...card }) => {
    const art = projectArtwork(project);
    return { ...card, image: art.editorial ? art.src : null };
  });
  return (
    <Section
      id="work"
      tone="violet"
      layout="stepped"
      wipe="down"
      bare
      bones={[
        [8, 3, "photograph"],
        [4, 3, "photograph"],
      ]}
      title={work.allStudies ? work.head.title : "Find a problem like yours"}
      lede={work.allStudies ? work.head.lede : undefined}
    >
      <Gallery slides={slides} filters={work.filters} link={work.link} studies={work.allStudies} />
    </Section>
  );
}
