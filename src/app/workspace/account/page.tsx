import { eq } from "drizzle-orm";

import { getDb } from "@/lib/db";
import { workspaceClients } from "@/lib/db/schema";
import { formatLongDay } from "@/lib/workspace/format";
import { currentClient } from "@/lib/workspace/security";
import { Icon } from "@/components/workspace/Icon";
import Access from "../Access";
import { SignOut } from "../SignOut";
import styles from "../workspace.module.css";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const client = await currentClient();
  if (!client) return <Access />;

  const [row] = await getDb()
    .select({ createdAt: workspaceClients.createdAt, verifiedAt: workspaceClients.verifiedAt })
    .from(workspaceClients)
    .where(eq(workspaceClients.id, client.id))
    .limit(1);

  return (
    <>
      <div className={styles.pageHead}>
        <div>
          <p className={styles.eyebrow}>Account</p>
          <h1 className={styles.pageTitle}>Your account</h1>
          <p className={styles.pageSub}>Your identity and access to this workspace.</p>
        </div>
      </div>

      <div className={styles.gridMain}>
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <h2 className={styles.panelTitle}>Profile</h2>
          </div>
          <div className={styles.settingsList}>
            <div className={styles.settingRow}>
              <div>
                <p className={styles.settingLabel}>Name</p>
                <p className={styles.settingNote}>How you are greeted in the workspace.</p>
              </div>
              <p className={styles.settingValue}>{client.displayName ?? "Not set"}</p>
            </div>
            <div className={styles.settingRow}>
              <div>
                <p className={styles.settingLabel}>Email</p>
                <p className={styles.settingNote}>The address you use to sign in.</p>
              </div>
              <p className={styles.settingValue}>{client.email}</p>
            </div>
            <div className={styles.settingRow}>
              <div>
                <p className={styles.settingLabel}>Email verified</p>
                <p className={styles.settingNote}>When you first confirmed this address.</p>
              </div>
              <p className={styles.settingValue}>
                {row?.verifiedAt ? formatLongDay(row.verifiedAt) : "—"}
              </p>
            </div>
            <div className={styles.settingRow}>
              <div>
                <p className={styles.settingLabel}>Client since</p>
                <p className={styles.settingNote}>When this workspace was created.</p>
              </div>
              <p className={styles.settingValue}>{row ? formatLongDay(row.createdAt) : "—"}</p>
            </div>
          </div>
        </section>

        <div className={styles.stack}>
          <section className={styles.panel}>
            <div className={styles.panelHead}>
              <h2 className={styles.panelTitle}>Security</h2>
            </div>
            <div className={styles.panelBody}>
              <p className={styles.settingNote} style={{ marginTop: 0 }}>
                You sign in with a single-use link sent to your email. There is no password to
                manage, and each link expires after 15 minutes.
              </p>
            </div>
          </section>

          <section className={styles.panel}>
            <div className={styles.panelBody}>
              <p className={styles.settingNote} style={{ marginTop: 0, marginBottom: 14 }}>
                Signed in on this device. Signing out ends this session.
              </p>
              <SignOut className={styles.buttonQuiet} />
            </div>
          </section>

          <a className={styles.buttonQuiet} href="mailto:contact@bpulse.dev">
            <Icon name="mail" />
            Contact the studio
          </a>
        </div>
      </div>
    </>
  );
}
