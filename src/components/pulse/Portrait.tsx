import Image from "next/image";
import type { Specialist } from "@/content/types";

/**
 * Where a larger original exists, use it: the roster points at the web-sized
 * file, and the homepage shows people at a size that deserves the full one.
 */
const fullSize: Record<string, string> = {
  najiullah: "/team/najiullah.png",
  moiz: "/team/moiz.jpeg",
  madiha: "/team/madiha.png",
};

/** Where in the frame the face sits, so a tall crop does not lose it. */
const focus: Record<string, string> = {
  aneeb: "50% 22%",
  fizza: "42% 22%",
  najiullah: "50% 18%",
  hassan: "46% 18%",
  moiz: "50% 30%",
  hamza: "50% 20%",
  madiha: "52% 30%",
};

export function portraitSource(person: Specialist) {
  return person.photo ? (fullSize[person.id] ?? person.photo) : undefined;
}

export function initialsOf(name: string) {
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function portraitLinkLabel(person: Specialist) {
  const initials = person.photo ? "" : initialsOf(person.name) + ", ";
  return `${initials}${person.name}, ${person.role}`;
}

/**
 * One portrait, framed on the face. Someone without a published photograph
 * is shown as their initials on mist, never as a stand-in face.
 */
export function Portrait({
  person,
  sizes,
  className,
}: {
  person: Specialist;
  sizes: string;
  className?: string;
}) {
  const src = portraitSource(person);
  return (
    <span className={className ? `bp-portrait ${className}` : "bp-portrait"}>
      {src ? (
        <Image
          src={src}
          alt={`${person.name}, ${person.role}`}
          fill
          sizes={sizes}
          style={{ objectPosition: focus[person.id] ?? "50% 25%" }}
        />
      ) : (
        <span
          className="bp-portrait-initials"
          role="img"
          aria-label={`${person.name}, ${person.role}. Photograph not published.`}
        >
          {initialsOf(person.name)}
        </span>
      )}
    </span>
  );
}
