import { brand } from "@/config/brand";
export const statuses = {
  open: "Open",
  pipeline: "Opening later",
  paused: "Paused",
  closed: "Closed",
};
export type Profile = {
  employment?: string;
  seniority?: string;
  hours?: string;
  country?: string;
  published?: string;
  closes?: string;
  responsibilities?: string;
  required?: string;
  preferred?: string;
  team?: string;
};
export type Role = {
  id: string;
  title: string;
  pod: string;
  status: string;
  location: string;
  band: string;
  summary: string;
  profile: Profile;
};
export function rolePath(role: Role) {
  const slug =
    role.id === "fd-001"
      ? "forward-deployed-engineer"
      : role.id === "qa-002"
        ? "qa-engineer"
        : "role-" + encodeURIComponent(role.id);
  return "/careers/" + slug;
}
export function effectiveRole(
  role: Role,
  today = new Date().toISOString().slice(0, 10)
): Role {
  const p = role.profile;
  if (p.closes && p.closes < today) return { ...role, status: "closed" };
  if (role.status === "open" && p.published && p.published > today)
    return { ...role, status: "pipeline" };
  return role;
}
export function description(role: Role) {
  const fd = role.id === "fd-001";
  const p = role.profile;
  return [
    [
      "What you’ll build",
      p.responsibilities ||
        (fd
          ? "Take a feature from a signed brief to a working release. Trace failures through the interface, API and database. When a fix lands, leave a test and a handover someone else can follow."
          : role.summary),
    ],
    [
      "What matters",
      p.required ||
        (fd
          ? "Read an unfamiliar codebase, reproduce a problem and explain the evidence. Be ready to estimate the work and say what you still need to check."
          : "We’ll share the role requirements here once confirmed."),
    ],
    [
      "Helpful experience",
      p.preferred ||
        (fd
          ? "A release you’ve supported after launch makes a useful example. Tell us about a trade-off you made, or a bug that changed how you test."
          : "Ask us about the experience that would be helpful for this role."),
    ],
    [
      "Who you’ll work with",
      p.team ||
        (fd
          ? "You’ll work with the delivery team and a senior engineer. A good handover lets the next person reproduce your results. You’ll take a client-facing role only after Gate 4."
          : role.pod),
    ],
  ];
}
export function jobPosting(
  role: Role,
  today = new Date().toISOString().slice(0, 10)
) {
  const p = role.profile;
  const range = /^\$([\d,]+)\s*[-–]\s*\$([\d,]+)\s*\/\s*month$/i.exec(
    role.band
  );
  if (
    effectiveRole(role, today).status !== "open" ||
    !p.published ||
    !p.country ||
    !p.employment ||
    !range ||
    !/^remote\b/i.test(role.location) ||
    (role.id !== "fd-001" && (!p.responsibilities || !p.required))
  )
    return null;
  const [minValue, maxValue] = range
    .slice(1)
    .map((n) => Number(n.replaceAll(",", "")));
  if (!minValue || !(maxValue >= minValue)) return null;
  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: role.title,
    url: brand.url + rolePath(role),
    description: description(role)
      .map(
        ([h, t]) =>
          "<p>" +
          [h, t].join(". ").replaceAll("&", "&amp;").replaceAll("<", "&lt;") +
          "</p>"
      )
      .join(""),
    identifier: {
      "@type": "PropertyValue",
      name: brand.legalName,
      value: role.id,
    },
    datePosted: p.published,
    validThrough: p.closes ? p.closes + "T23:59:59Z" : undefined,
    employmentType: p.employment,
    jobLocationType: "TELECOMMUTE",
    applicantLocationRequirements: { "@type": "Country", name: p.country },
    hiringOrganization: {
      "@type": "Organization",
      name: brand.legalName,
      sameAs: brand.url,
      logo: brand.url + brand.logo,
    },
    baseSalary: {
      "@type": "MonetaryAmount",
      currency: "USD",
      value: {
        "@type": "QuantitativeValue",
        minValue,
        maxValue,
        unitText: "MONTH",
      },
    },
  };
}
