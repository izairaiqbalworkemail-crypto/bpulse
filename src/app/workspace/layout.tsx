import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { initialsOf } from "@/components/pulse/Portrait";
import { AppNav } from "@/components/workspace/AppNav";
import { currentClient } from "@/lib/workspace/security";
import { clientUnreadTotal } from "@/lib/workspace/conversation";
import { clientUnreadNotifications, listClientProjects } from "@/lib/platform/queries";
import { SignOut } from "./SignOut";
import styles from "./workspace.module.css";

export const metadata: Metadata = {
  title: "Client workspace",
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
};

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const client = await currentClient();

  // The verification screen has no identity yet, so it gets a bare shell.
  if (!client) {
    return (
      <div className={styles.page}>
        <main id="main" className={styles.authShell}>
          {children}
        </main>
      </div>
    );
  }

  const initials = initialsOf(client.displayName || client.email);
  const [unread, rows, notifications] = await Promise.all([
    clientUnreadTotal(client.id),
    listClientProjects(client.id),
    clientUnreadNotifications(client.id).catch(() => 0),
  ]);

  const projects = rows.map(({ id, name, readyDeliverables }) => ({ id, name, readyDeliverables }));
  return (
    <div className={styles.page}>
      <a className={styles.skipLink} href="#main">
        Skip to content
      </a>
      <div className={styles.app}>
        <aside className={styles.sidebar}>
          <div className={styles.brandRow}>
            <Link href="/workspace" className={styles.brand} aria-label="bpulse workspace">
              <Logo />
              bpulse
            </Link>
          </div>
          <AppNav projects={projects} unread={unread} notifications={notifications} />
          <div className={styles.sidebarFoot}>
            <span className={styles.avatar} aria-hidden="true">
              {initials}
            </span>
            <span className={styles.identity}>
              <span className={styles.identityName}>{client.displayName ?? "Your workspace"}</span>
              <span className={styles.identityEmail}>{client.email}</span>
            </span>
            <SignOut />
          </div>
        </aside>

        <div className={styles.main}>
          <header className={styles.mobileBar}>
            <Link href="/workspace" className={styles.brand} aria-label="bpulse workspace">
              <Logo />
              bpulse
            </Link>
            <AppNav mobile projects={projects} unread={unread} notifications={notifications} />
          </header>
          <main id="main" className={styles.content}>
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
