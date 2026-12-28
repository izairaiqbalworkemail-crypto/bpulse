import type { Metadata } from "next";
import { Desk } from "@/components/workspace/Desk";

import { initialsOf } from "@/components/pulse/Portrait";
import { AppNav } from "@/components/workspace/AppNav";
import { currentClient } from "@/lib/workspace/security";
import { clientUnreadTotal } from "@/lib/workspace/conversation";
import {
  clientUnreadNotifications,
  listClientProjects,
} from "@/lib/platform/queries";
import { SignOut } from "./SignOut";
import styles from "./workspace.module.css";

export const metadata: Metadata = {
  title: "Client workspace",
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
};

export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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

  const projects = rows.map(({ id, name, readyDeliverables }) => ({
    id,
    name,
    readyDeliverables,
  }));
  return (
    <div className={styles.page}>
      <a className={styles.skipLink} href="#main">
        Skip to content
      </a>
      <Desk
        identity={client.displayName || client.email}
        initials={initials}
        alerts={notifications}
        nav={
          <AppNav
            projects={projects}
            unread={unread}
            notifications={notifications}
          />
        }
        logout={<SignOut />}
        projects={projects}
        content={styles.content}
      >
        {children}
      </Desk>
    </div>
  );
}
