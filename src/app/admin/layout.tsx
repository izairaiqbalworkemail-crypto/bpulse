import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { headers } from "next/headers";

import { AdminLogoutButton } from "@/components/admin/AdminLogoutButton";
import { AdminNav, type NavCounts } from "@/components/admin/AdminNav";
import { Logo } from "@/components/Logo";
import { getNavCounts } from "@/lib/admin/overview";
import { readSessionFromCookieHeader } from "@/lib/security/studio-auth";

import styles from "./admin.module.css";

export const metadata: Metadata = {
  title: "Operations",
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
};

function initialsOf(value: string): string {
  const name = value.split("@")[0] ?? value;
  return name.slice(0, 2).toUpperCase();
}

export default async function AdminLayout({ children }: Readonly<{ children: ReactNode }>) {
  const cookieHeader = (await headers()).get("cookie");
  const session = readSessionFromCookieHeader(cookieHeader);

  // The sign-in screen has no identity yet, so it gets a bare shell.
  if (!session) return <main id="main">{children}</main>;

  let counts: NavCounts = null;
  try {
    counts = await getNavCounts();
  } catch {
    counts = null;
  }

  return (
    <div className={styles.page}>
      <a className={styles.skipLink} href="#main">
        Skip to content
      </a>
      <div className={styles.app}>
        <aside className={styles.sidebar}>
          <div className={styles.brandRow}>
            <Link href="/admin" className={styles.brand} aria-label="bpulse operations">
              <Logo />
              bpulse
            </Link>
          </div>
          <p className={styles.navLabel}>Operations</p>
          <AdminNav counts={counts} />
          <div className={styles.sidebarFoot}>
            <span className={styles.avatar} aria-hidden="true">
              {initialsOf(session.email)}
            </span>
            <span className={styles.identity}>
              <span className={styles.identityName}>Studio</span>
              <span className={styles.identityEmail}>{session.email}</span>
            </span>
            <AdminLogoutButton />
          </div>
        </aside>

        <div className={styles.main}>
          <header className={styles.mobileBar}>
            <Link href="/admin" className={styles.brand} aria-label="bpulse operations">
              <Logo />
              bpulse
            </Link>
            <AdminLogoutButton />
          </header>
          <div className={styles.mobileNav}>
            <AdminNav variant="bar" counts={counts} />
          </div>
          <main id="main" className={styles.content}>
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
