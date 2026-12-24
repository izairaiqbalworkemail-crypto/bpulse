import { describe, expect, it } from "vitest";
import { getLot } from "@/content/lots";
import { getSpecialist } from "@/content/specialists";
import {
  admission,
  assignedCrew,
  assignmentHistory,
  assignmentStatus,
  signalsClosed,
} from "@/lib/assignment";

describe("assignment", () => {
  it("only credits named contributions and never assigns a study", () => {
    expect(assignedCrew(getLot("deepidv"))).toEqual([]);
    expect(assignedCrew(getLot("relay")).map((c) => c.person.id)).toEqual([
      "aneeb",
    ]);
  });

  it("never implies availability from a public profile", () => {
    expect(assignmentStatus(getSpecialist("aneeb"))).toBe("unconfirmed");
    expect(assignmentStatus(getSpecialist("hassan"))).toBe("unconfirmed");
  });

  it("refuses a clearance date", () => {
    const line = admission(getSpecialist("hassan"));
    expect(line.standing).toBe("Client-facing · Gate 4");
    expect(line.dateNote).toMatch(/not published yet/i);
  });

  it("does not infer an assignment from matching expertise", () => {
    expect(signalsClosed(getSpecialist("fizza"))).toEqual([]);
    expect(assignmentHistory(getSpecialist("fizza"))).toEqual([]);
    expect(
      assignmentHistory(getSpecialist("aneeb")).map((c) => c.lot.slug)
    ).toEqual(["relay", "clipdesk", "breakthrough-pulse"]);
  });
});
