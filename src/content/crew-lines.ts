import { specialists } from "./specialists";

export const crewJourney: Record<string, string> = Object.fromEntries(
  specialists.map((person) => [person.id, person.bio])
);

// Intake routing groups used by the matching service. The people directory
// uses the richer capabilities graph for discovery.
export const crewCapability: Record<string, string> = {
  aneeb: "Delivery",
  zaira: "Delivery",
  fizza: "Delivery",
  mehak: "Integration",
  najiullah: "Intelligence",
  hassan: "Delivery",
  kamran: "Delivery",
  aleena: "Delivery",
  moiz: "Delivery",
  hamza: "Operations",
  madiha: "Operations",
};
