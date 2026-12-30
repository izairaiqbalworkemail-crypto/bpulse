import { describe, expect, it, vi } from "vitest";
import sitemap from "@/app/sitemap";
import { catalogFor } from "@/components/pulse/work/data";
import { matches, selectedOptions } from "@/components/pulse/work/facets";
import { resolveOrigin } from "@/lib/intake/origin";
import {
  capabilities,
  capabilitiesForOffer,
  capabilitiesForPerson,
  getCapability,
  offerForCapability,
} from "./capabilities";
import { legalDocuments, publicDocument } from "./documents";
import {
  peopleRegister,
  productRegister,
  projectRegister,
  projectsForPerson as internalProjects,
} from "./master";
import { missionBySlug } from "./missions";
import {
  findProject,
  getProject,
  projects,
  projectsForPerson,
  projectsForTechnology,
  relatedProjects,
} from "./projects";
import { getSpecialist, specialists } from "./specialists";

vi.mock("@/lib/careers/registry", () => ({listOpenings: async () => []}));
vi.mock("server-only", () => ({}));

describe("publication and referral boundaries", () => {
  it("keeps internal candidates, aliases and unpublished agreements out of public routes and intake", async () => {
    const paths = (await sitemap()).map((item) => new URL(item.url).pathname);
    expect(new Set(paths).size).toBe(paths.length);
    expect(new Set(projectRegister.map((p) => p.id)).size).toBe(
      projectRegister.length
    );
    for (const product of productRegister) {
      for (const id of product.projectIds)
        expect(projectRegister.some((p) => p.id === id)).toBe(true);
    }
    for (const person of peopleRegister) {
      expect(internalProjects(person.id).map((r) => r.id)).toEqual(
        person.projectIds
      );
    }
    for (const record of projectRegister) {
      for (const id of record.people)
        expect(peopleRegister.some((r) => r.id === id)).toBe(true);
      if (record.example)
        expect(getProject(record.example).kind).toBe("practice");
      if (record.publication === "studio") {
        expect(getProject(record.id).kind).toBe("studio");
      } else if (record.publication === "reference") {
        expect(getProject(record.id).kind).toBe("practice");
        expect(getProject(record.id).contributions).toEqual([]);
      } else {
        for (const project of [
          record.id,
          ...record.aliases,
          ...(record.possibleAliases ?? []),
        ]) {
          expect(findProject(project)).toBeUndefined();
          expect(paths).not.toContain("/work/" + project);
          expect(resolveOrigin({ project })).toBeUndefined();
        }
      }
    }
    for (const doc of legalDocuments.filter(
      (d) => d.status !== "current" || d.family !== "public"
    )) {
      for (const slug of [doc.slug, ...(doc.aliases ?? [])]) {
        expect(publicDocument(slug)).toBeNull();
        expect(paths).not.toContain("/legal/" + slug);
      }
    }
  });
  it("requires explicit contributions and traverses project, technology and capability links in both directions", () => {
    expect(new Set(projects.map((p) => p.id)).size).toBe(projects.length);
    for (const p of projects) {
      if (p.kind === "practice") expect(p.contributions).toEqual([]);
      expect(p.people).toEqual(p.contributions.map((c) => c.personId));
      for (const c of p.contributions) {
        expect(projectsForPerson(getSpecialist(c.personId).id)).toContain(p);
        expect(c.line.trim()).not.toBe("");
      }
      for (const id of p.capabilities)
        expect(getCapability(id).evidence.map((e) => e.slug)).toContain(p.id);
      for (const tech of p.technologies)
        expect(projectsForTechnology(tech)).toContain(p);
      expect(relatedProjects(p.id)).not.toContain(p);
      expect(resolveOrigin({ project: p.id })?.origin).toEqual({
        project: p.id,
      });
    }
    for (const person of specialists)
      expect(capabilitiesForPerson(person.id).length).toBeGreaterThan(0);
    for (const cap of capabilities) {
      expect(getProject(cap.focus).capabilities).toContain(cap.id);
      expect(missionBySlug(cap.mission)).toBeTruthy();
      expect(capabilitiesForOffer(offerForCapability(cap.id).id)).toContain(
        cap
      );
      for (const id of cap.people)
        expect(capabilitiesForPerson(getSpecialist(id).id)).toContain(cap);
    }
  });
  it("round-trips each catalog facet and its generated links", () => {
    const { items, groups } = catalogFor(projects);
    for (const group of groups)
      for (const option of group.options) {
        const selected = selectedOptions(
          groups,
          new URLSearchParams({ [group.id]: option.value })
        );
        const result = items.filter((item) => matches(item, [], selected));
        expect(result.length).toBeGreaterThan(0);
        expect(result).toEqual(
          items.filter((i) => i.facets[group.id].includes(option.value))
        );
      }
  });
  it("retains known attribution while ignoring arbitrary text and ambiguous inputs", () => {
    const safe = { project: "relay", person: "aneeb", capability: "agents" };
    expect(
      resolveOrigin({
        ...safe,
        referral: "unsolicited",
        mission: ["duplicate", "duplicate"],
      })?.origin
    ).toEqual(safe);
    expect(
      resolveOrigin({
        person: ["aneeb"],
        project: "unknown",
        mission: "missing",
        capability: "missing",
      })
    ).toBeUndefined();
  });
});
