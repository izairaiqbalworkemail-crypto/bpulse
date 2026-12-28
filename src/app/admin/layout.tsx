import { Suspense } from "react";
import Loading from "./loading";
import { getDb } from "@/lib/db";
import { engagements } from "@/lib/db/schema";
import { desc } from "drizzle-orm";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Desk } from "@/components/workspace/Desk";
import { headers } from "next/headers";

import { AdminLogoutButton } from "@/components/admin/AdminLogoutButton";
import { AdminNav, type NavCounts } from "@/components/admin/AdminNav";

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

export default async function AdminLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const cookieHeader = (await headers()).get("cookie");
  const session = readSessionFromCookieHeader(cookieHeader);

  // The sign-in screen has no identity yet, so it gets a bare shell.
  if (!session) return <main id="main">{children}</main>;

  return (
    <Suspense fallback={<Loading />}>
      <StudioDesk email={session.email}>{children}</StudioDesk>
    </Suspense>
  );
}

async function StudioDesk({
  email,
  children,
}: {
  email: string;
  children: ReactNode;
}) {
  let counts: NavCounts = null;
  let projects: { id: string; name: string }[] = [];
  try {
    [counts, projects] = await Promise.all([
      getNavCounts(),
      getDb()
        .select({ id: engagements.id, name: engagements.name })
        .from(engagements)
        .orderBy(desc(engagements.createdAt))
        .limit(300)
        .catch(() => []),
    ]);
  } catch {
    counts = null;
  }

  return (
    <div className={styles.page}>
      <a className={styles.skipLink} href="#main">
        Skip to content
      </a>
      <Desk
        admin
        identity={email}
        initials={initialsOf(email)}
        alerts={counts?.conversations ?? 0}
        nav={<AdminNav counts={counts} />}
        logout={<AdminLogoutButton />}
        projects={projects}
        content={styles.content}
      >
        {children}
      </Desk>
    </div>
  );
}
