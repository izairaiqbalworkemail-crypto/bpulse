import styles from "./shell.module.css";
import type { ReactNode } from "react";
import Link from "next/link";
export const metadata = {
  robots: { index: false, follow: false, nocache: true },
};
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { readSessionFromCookieHeader } from "@/lib/security/studio-auth";

type Props = {
  children: ReactNode;
};

const studioViews = [
  { href: "/studio/careers", label: "Careers" },
  { href: "/studio/matches", label: "Matches" },
  { href: "/studio/briefs", label: "Briefs" },
  { href: "/admin", label: "Operations" },
] as const;

/**
 * The studio workspace. An application shell, not a marketing page.
 */
export default async function StudioLayout({ children }: Readonly<Props>) {
  const session = readSessionFromCookieHeader((await headers()).get("cookie"));
  if (!session) notFound();

  return (
    <div className="em-app">
      <div className="em-app-bar">
        <div className={`em-shell em-app-bar-inner ${styles.bar}`}>
          <span className="em-app-title">Studio</span>
          <nav aria-label="Studio views" className="em-app-nav">
            {studioViews.map((view) => (
              <Link key={view.href} href={view.href} className="em-app-link">
                {view.label}
              </Link>
            ))}
          </nav>
          <span className="em-app-link">{session.email}</span>
        </div>
      </div>
      <div className="em-shell em-app-body">{children}</div>
    </div>
  );
}
