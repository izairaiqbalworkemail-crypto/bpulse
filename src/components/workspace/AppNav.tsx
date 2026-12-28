"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Icon, type IconName } from "./Icon";
import styles from "@/app/workspace/workspace.module.css";

const items: { href: string; label: string; icon: IconName; exact?: boolean }[] = [
  { href: "/workspace", label: "Overview", icon: "overview", exact: true },
  { href: "/workspace/projects", label: "Projects", icon: "project" },
  { href: "/workspace/requests", label: "Requests", icon: "requests" },
  { href: "/workspace/notifications", label: "Notifications", icon: "bell" },
  { href: "/workspace/account", label: "Account", icon: "account" },
];

/** The portal navigation. `bar` is the horizontal mobile variant. */
export function AppNav({
  variant = "sidebar",
  unread = 0,
  notifications = 0,
}: {
  variant?: "sidebar" | "bar";
  unread?: number;
  notifications?: number;
}) {
  const pathname = usePathname();
  return (
    <nav className={`${styles.nav} ${variant === "bar" ? styles.navBar : ""}`} aria-label="Workspace">
      {items.map((item) => {
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(item.href + "/");
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`${styles.navItem} ${active ? styles.navItemActive : ""}`}
            aria-current={active ? "page" : undefined}
          >
            <Icon name={item.icon} />
            <span>{item.label}</span>
            {item.href === "/workspace/requests" && unread > 0 ? (
              <span className={styles.navItemUnread} aria-label={`${unread} unread`}>
                {unread}
              </span>
            ) : null}
            {item.href === "/workspace/notifications" && notifications > 0 ? (
              <span className={styles.navItemUnread} aria-label={`${notifications} unread notifications`}>
                {notifications}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
