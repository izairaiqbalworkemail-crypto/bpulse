import { planFields } from "@/lib/careers/onboarding";
import type { Application } from "@/lib/careers/records";
import { Action } from "./Action";
import s from "./talent.module.css";
export function Plan({
  app: a,
  owner = false,
}: {
  app: Application;
  owner?: boolean;
}) {
  if (a.state !== "accepted" || !a.offer?.accepted) return null;
  const control = { id: a.id, endpoint: "admin/manage", confirm: true };
  if (!a.onboarding)
    return owner ? (
      <details>
        <summary>Publish onboarding plan</summary>
        <Action {...control} action="onboard" label="Publish private plan">
          <p>
            Use approved instructions and references only. Leave identity
            documents, credentials and contracts in their restricted systems.
            Keep tasks in Kept.
          </p>
          {Object.entries(planFields).map(([k, v]) => (
            <label key={k}>
              {v}
              <textarea name={k} rows={3} required maxLength={1800} />
            </label>
          ))}
        </Action>
      </details>
    ) : (
      <p>
        Your onboarding plan will appear here when {a.offer.owner} publishes it.
      </p>
    );
  return (
    <section className={s.plan}>
      <div className={s.imprint}>Onboarding / {a.offer.start}</div>
      <h2>Welcome, {a.name}.</h2>
      <p>{a.onboarding.welcome}</p>
      <p>Your onboarding owner is {a.offer.owner}.</p>
      {Object.entries(planFields)
        .slice(1)
        .map(([k, v]) => (
          <details key={k}>
            <summary>{v}</summary>
            <p>{a.onboarding?.[k]}</p>
          </details>
        ))}
      <p>
        First-week checklist ·{" "}
        {a.onboarding.acknowledged ? "Reviewed" : "Awaiting review"}
      </p>
      {!owner && !a.onboarding.acknowledged && (
        <Action
          action="acknowledge"
          id={a.id}
          label="I’ve reviewed my first week"
        />
      )}
      {a.gate === "4" ? (
        <p>Gate 4 · Supervised work has started.</p>
      ) : (
        owner && (
          <Action
            {...control}
            action="supervise"
            label="Record start of Gate 4"
          >
            <p>
              Confirm the signed agreement, compensation, engagement status,
              approved client scope and evaluation workload. This records the
              start only. Grant access separately.
            </p>
          </Action>
        )
      )}
    </section>
  );
}
