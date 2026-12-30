import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { products, productBySlug, productCta, releaseLabel } from "./products";
import { findProject } from "./projects";

describe("product registry", () => {
  it("gives every product a matching studio project and a public path", () => {
    expect(products.map((product) => product.slug)).toEqual(["relay", "kept", "clipdesk", "perkly"]);
    for (const product of products) {
      expect(findProject(product.slug)?.kind).toBe("studio");
      expect(releaseLabel[product.release]).toBeTruthy();
      expect(product.site.href.startsWith("https://")).toBe(true);
      expect(product.id).toBe(product.slug);
      expect(product.lastVerified).toBeTruthy();
      expect(product.brand.accent.startsWith("#")).toBe(true);
      expect(product.capabilities.length).toBeGreaterThan(0);
    }
  });

  it("points screenshots at files that exist", () => {
    const missing: string[] = [];
    for (const product of products) {
      for (const view of [...product.views, product.mobile]) {
        if (!existsSync(join(process.cwd(), "public", view.src))) missing.push(view.src);
      }
    }
    expect(missing).toEqual([]);
  });

  it("matches every tour step with a description and provides desktop views", () => {
    for (const product of products) {
      const project = findProject(product.slug);
      expect(project?.walkthrough?.steps).toHaveLength(product.spotlight.stepLabels.length);
      expect(product.views.length).toBeGreaterThan(0);
    }
  });

  it("uses the internal page when a public destination is unavailable", () => {
    const perkly = productBySlug("perkly")!;
    expect(productCta(perkly).href).toBe("https://perkly.bpulse.dev/");
    expect(
      productCta({
        ...perkly,
        site: { ...perkly.site, available: false },
      }).href
    ).toBe("/products/perkly");
  });
});
