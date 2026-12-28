import { eq } from "drizzle-orm";

import { getDb } from "@/lib/db";
import { notificationPreferences, workspaceClients } from "@/lib/db/schema";
import { formatLongDay } from "@/lib/workspace/format";
import { currentClient } from "@/lib/workspace/security";
import { Icon } from "@/components/workspace/Icon";
import Access from "../Access";
import { SignOut } from "../SignOut";
import { SettingsForm } from "./SettingsForm";
import { emailOptions } from "./preferences";
import shell from "../workspace.module.css";
import styles from "./account.module.css";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const client = await currentClient();
  if (!client) return <Access />;

  const [[row], choices] = await Promise.all([
    getDb()
      .select({ createdAt: workspaceClients.createdAt, verifiedAt: workspaceClients.verifiedAt })
      .from(workspaceClients)
      .where(eq(workspaceClients.id, client.id))
      .limit(1),
    getDb()
      .select({ kind: notificationPreferences.kind, enabled: notificationPreferences.enabled })
      .from(notificationPreferences)
      .where(eq(notificationPreferences.clientId, client.id)),
  ]);
  const preferences = new Map(choices.map((item) => [item.kind, item.enabled]));

  return (
    <div className={styles.account}>
      <header className={shell.pageHead}>
        <h1 className={shell.pageTitle}>Your account</h1>
      </header>
      <div className={styles.layout}>
        <section id="profile" className={styles.panel} aria-labelledby="profile-title">
          <h2 id="profile-title">Profile</h2>
          <SettingsForm section="profile" clientId={client.id}>
            <label className={styles.name}>
              Display name
              <input
                type="text"
                name="displayName"
                autoComplete="name"
                defaultValue={client.displayName ?? ""}
                maxLength={100}
                required
              />
            </label>
          </SettingsForm>
          <dl>
            <dt>Sign-in email</dt>
            <dd>{client.email}</dd>
            {row?.verifiedAt && (
              <>
                <dt>Verified on</dt>
                <dd>{formatLongDay(row.verifiedAt)}</dd>
              </>
            )}
            {row?.createdAt && (
              <>
                <dt>Client since</dt>
                <dd>{formatLongDay(row.createdAt)}</dd>
              </>
            )}
          </dl>
        </section>

        <section id="preferences" className={styles.panel} aria-labelledby="preferences-title">
          <h2 id="preferences-title">Email preferences</h2>
          <p>
            Choose which project notifications to receive by email when delivery is available. You’ll still
            see all of them in your workspace.
          </p>
          <SettingsForm section="preferences" clientId={client.id}>
            <div className={styles.choices}>
              {emailOptions.map(([kind, label]) => (
                <label key={kind} className={styles.choice}>
                  {label}
                  <input type="checkbox" name={kind} defaultChecked={preferences.get(kind) ?? true} />
                </label>
              ))}
            </div>
          </SettingsForm>
        </section>

        <section id="security" className={styles.panel} aria-labelledby="security-title">
          <h2 id="security-title">Security</h2>
          <p>
            Your sign-in links work once and expire after 15 minutes. Sign out when you finish on a shared
            device.
          </p>
          <div className={styles.actions}>
            <SignOut className={styles.quiet} />
            <a className={styles.contact} href="mailto:contact@bpulse.dev">
              <Icon name="mail" /> Contact the studio
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
