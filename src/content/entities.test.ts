import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { brand } from "@/config/brand";
import { specialists } from "./specialists";
import { products } from "./products";
import { projects } from "./projects";
import { serviceLines } from "./services";
import { guides } from "./guides";
import {
  ORGANIZATION_ID,
  WEBSITE_ID,
  entityRegistry,
  personEntityId,
  productEntityId,
  projectClass,
  tools,
  validateEntityRegistry,
  verifiedSameAs,
  worksForStudio,
} from "./entities";

describe("entity registry", () => {
  it("covers the organization, website, every person, product, service, project, guide and tool", () => {
    const registry = entityRegistry();
    expect(registry.some((entity) => entity.id === ORGANIZATION_ID)).toBe(true);
    expect(registry.some((entity) => entity.id === WEBSITE_ID)).toBe(true);
    expect(registry.filter((entity) => entity.kind === "person")).toHaveLength(specialists.length);
    expect(registry.filter((entity) => entity.kind === "product")).toHaveLength(products.length);
    expect(registry.filter((entity) => entity.kind === "service")).toHaveLength(serviceLines.length);
    expect(registry.filter((entity) => entity.kind === "project")).toHaveLength(projects.length);
    expect(registry.filter((entity) => entity.kind === "guide")).toHaveLength(guides.length);
    expect(registry.filter((entity) => entity.kind === "tool")).toHaveLength(tools.length);
  });

  it("gives every entity a unique stable id and an https or site url", () => {
    expect(validateEntityRegistry()).toEqual([]);
    for (const entity of entityRegistry()) {
      expect(entity.id.startsWith(brand.url)).toBe(true);
      expect(entity.url.startsWith("https://")).toBe(true);
    }
  });

  it("publishes sameAs only from verified https profiles", () => {
    const org = entityRegistry().find((entity) => entity.id === ORGANIZATION_ID);
    expect(org?.sameAs).toEqual([...brand.profiles]);
    for (const person of specialists) {
      expect(verifiedSameAs(person).every((url) => url.startsWith("https://"))).toBe(true);
    }
    expect(verifiedSameAs(specialists.find((p) => p.id === "aneeb")!)).toEqual([
      "https://www.linkedin.com/in/aneebiqbal",
      "https://github.com/aneebiqbal",
    ]);
  });

  it("treats only the founder as working for the studio", () => {
    expect(worksForStudio("aneeb")).toBe(true);
    for (const person of specialists.filter((item) => item.id !== "aneeb")) {
      expect(worksForStudio(person.id), person.id).toBe(false);
    }
  });

  it("classifies studio products separately from engineering studies", () => {
    expect(projectClass("studio")).toBe("company-owned");
    expect(projectClass("practice")).toBe("engineering-study");
    expect(projectClass("experience")).toBe("client-work");
    for (const product of products) {
      expect(productEntityId(product.slug)).toBe(`${brand.url}/products#${product.slug}`);
    }
  });

  it("points every published photograph at a file that exists", () => {
    const missing: string[] = [];
    for (const person of specialists) {
      if (!person.photo) continue;
      const file = join(process.cwd(), "public", person.photo);
      if (!existsSync(file)) missing.push(person.photo);
    }
    expect(missing).toEqual([]);
  });

  it("keeps person ids aligned with the public profile addresses", () => {
    for (const person of specialists) {
      expect(personEntityId(person.id)).toBe(`${brand.url}/team/${person.id}#person`);
    }
  });
});
