import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { initialsOf } from "@/components/pulse/Portrait";
import { AppNav } from "@/components/workspace/AppNav";
import { Icon } from "@/components/workspace/Icon";
import { currentClient } from "@/lib/workspace/security";
import { clientUnreadTotal } from "@/lib/workspace/conversation";
import { clientUnreadNotifications } from "@/lib/platform/queries";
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
        <main id="main" className={styles.authShell}>{children}</main>
      </div>
    );
  }

  const initials = initialsOf(client.displayName || client.email);
  const [unread, notifications] = await Promise.all([
    clientUnreadTotal(client.id),
    clientUnreadNotifications(client.id).catch(() => 0),
  ]);

  return (
    <div className={styles.page}>
      <a className={styles.skipLink} href="#main">
        Skip to content
      </a>
      <div className={styles.app}>
        <aside className={styles.sidebar}>
          <div className={styles.brandRow}>
            <Link href="/workspace" className={styles.brand} aria-label="Breakthrough Pulse workspace">
              <Logo />
              bpulse
            </Link>
          </div>
          <p className={styles.navLabel}>Workspace</p>
          <AppNav unread={unread} notifications={notifications} />
          <a className={styles.newRequest} href="/contact">
            <Icon name="plus" />
            New request
          </a>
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
            <Link href="/workspace" className={styles.brand} aria-label="Breakthrough Pulse workspace">
              <Logo />
              bpulse
            </Link>
            <SignOut />
          </header>
          <div className={styles.mobileNav}>
            <AppNav variant="bar" unread={unread} notifications={notifications} />
          </div>
          <main id="main" className={styles.content}>
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
