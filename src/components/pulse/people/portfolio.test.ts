import { describe, expect, it } from "vitest";
import { specialists, getSpecialist } from "@/content/specialists";
import { projectsForPerson } from "@/content/projects";
import { capabilitiesForPerson, needs } from "@/content/capabilities";
import { directory, portfolioFor } from "./portfolio";
import { guideFor } from "./guide";
import { greeting, reply } from "./replies";

describe("portfolio directory and local assistant", () => {
  it("includes every person exactly once, with relevant work and all official credits", () => {
    expect(new Set(directory)).toEqual(new Set(specialists));
    for (const person of directory) {
      const rows = portfolioFor(person);
      expect(rows.length).toBeGreaterThan(0);
      expect(new Set(rows.map((row) => row.project.id)).size).toBe(rows.length);
      expect(
        rows.filter((row) => row.credit).map((row) => row.project)
      ).toEqual(projectsForPerson(person.id));
      for (const { project, credit } of rows) {
        if (!credit)
          expect(
            project.capabilities.some((skill) =>
              capabilitiesForPerson(person.id).some((c) => c.id === skill)
            )
          ).toBe(true);
      }
    }
  });
  it("links each highlighted project and person in the graph", () => {
    for (const need of needs) {
      const examples = need.people.map((id) =>
        portfolioFor(getSpecialist(id)).map((entry) => entry.project.id)
      );
      for (const slug of need.examples) expect(examples.flat()).toContain(slug);
      for (const work of examples)
        expect(need.examples.some((id) => work.includes(id))).toBe(true);
    }
  });
  it("drafts an editable note from the visitor’s answers and drops cancelled input", () => {
    const questions = new Set();
    for (const person of directory) {
      const g = guideFor(person);
      const start = reply(g, "Help me write a brief");
      const detail = reply(g, "I’m building a shop.", start);
      questions.add(detail.body);
      expect(reply(g, "Cancel brief", detail)).toEqual(greeting(g));
      const timing = reply(g, "The customer should see a clear price.", detail);
      expect(timing.note).toBeUndefined();
      const ready = reply(g, "Next month", timing);
      expect(ready.note).toContain(g.name);
      expect(ready.note).toContain("I’m building a shop.");
      expect(ready.note).toContain("clear price");
      expect(ready.note).toContain("Next month");
    }
    expect(questions.size).toBe(directory.length);
  });
  it.each(directory)(
    "answers as an assistant on $name’s portfolio",
    (person) => {
      const g = guideFor(person);
      expect(greeting(g).body).toContain(g.first + "’s portfolio assistant");
      expect(reply(g, "Are you human?").body).toContain("automated");
      expect(reply(g, g.topic).body.length).toBeGreaterThan(85);
      expect(reply(g, "How much will it cost?").body).toContain(
        g.services[0].price
      );
      expect(reply(g, "How do I contact you?").links?.[0].url).toBe(
        "/contact?person=" + g.id
      );
      expect(reply(g, "Which tools do you use?").body).toContain(g.stack[0]);
      const links = reply(g, "Show me projects").links;
      for (const work of g.work) {
        expect(links?.some((link) => link.url === "/work/" + work.id)).toBe(
          true
        );
        const first = reply(g, work.name);
        expect(first.project).toBe(work.id);
        expect(first.body).toContain(work.credit ?? "no published credit");
        expect(reply(g, "What was the outcome?", first).body).toContain(
          work.outcome
        );
        expect(reply(g, "Which tools?", first).body).toContain(work.tools[0]);
      }
    }
  );
  it("gives distinct help, keeps independent practices separate and never guesses social accounts", () => {
    expect(
      new Set(
        directory.map((person) => {
          const g = guideFor(person);
          return reply(g, g.topic).body;
        })
      ).size
    ).toBe(directory.length);
    const f = guideFor(getSpecialist("fizza"));
    expect(reply(f, "Can I hire you?").body).toContain("independently");
    expect(reply(f, "LinkedIn").links?.[0].url).toBe("/contact?person=fizza");
    expect(reply(f, "StartUPulse").links?.[0].url).toBe("/contact?person=fizza");
    const founder = guideFor(getSpecialist("aneeb"));
    expect(reply(founder, "StartUPulse").links).toEqual([
      { label: "StartUPulse", url: "https://joinstartupulse.com/founders/aneeb-iqbal" },
    ]);
    const a = guideFor(getSpecialist("aleena"));
    expect(reply(a, "LinkedIn").links?.[0].url).toBe(
      getSpecialist("aleena").linkedin
    );
    expect(reply(a, "invent a reference").body).toContain("can’t verify");
  });
});
