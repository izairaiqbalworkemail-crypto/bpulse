import { Action } from "@/components/careers/Action";
import { statuses, type Role } from "@/lib/careers/roles";
export function JobComposer({ job }: { job?: Role }) {
  const p = job?.profile;
  return (
    <Action
      id={job?.id}
      action="role"
      endpoint="/api/admin/careers/jobs"
      label="Save role"
      confirm
    >
      <label>
        Publication
        <select name="status" defaultValue={job?.status || "pipeline"}>
          {Object.entries(statuses).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      {Object.entries({
        title: "Role title",
        pod: "Department",
        location: "Working location",
        band: "Pay band",
        summary: "Why the role exists",
      }).map(([k, v]) => (
        <label key={k}>
          {v}
          <input
            name={k}
            defaultValue={
              job?.[k as "title" | "pod" | "location" | "band" | "summary"]
            }
            required
          />
        </label>
      ))}
      <label>
        Employment type
        <select name="employment" defaultValue={p?.employment || ""}>
          <option value="">Unconfirmed</option>
          {[
            "FULL_TIME",
            "PART_TIME",
            "CONTRACTOR",
            "INTERN",
            "TEMPORARY",
            "OTHER",
          ].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
      <label>
        Original publication date
        <input
          name="published"
          type="date"
          readOnly={!!p?.published}
          defaultValue={p?.published}
        />
      </label>
      <label>
        Closing date (UTC)
        <input name="closes" type="date" defaultValue={p?.closes} />
      </label>
      {(
        [
          "country",
          "hours",
          "seniority",
          "responsibilities",
          "required",
          "preferred",
          "team",
        ] as const
      ).map((k, i) => (
        <label key={k}>
          {
            [
              "Eligible country for remote work",
              "Working hours",
              "Seniority",
              "Responsibilities",
              "Required qualifications",
              "Preferred qualifications",
              "Team",
            ][i]
          }
          {i < 3 ? (
            <input name={k} defaultValue={p?.[k]} />
          ) : (
            <textarea name={k} rows={3} defaultValue={p?.[k]} />
          )}
        </label>
      ))}
    </Action>
  );
}
