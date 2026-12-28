"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { AdminIcon } from "./AdminIcon";
import { adminNavGroups } from "./navItems";
import styles from "@/app/admin/admin.module.css";

export type NavCounts = { inbox?: number; follow?: number; conversations?: number } | null;

/**
 * The operations navigation. `bar` is the horizontal variant under the mobile
 * header, so the two layouts share one source of items and one active rule.
 */
export function AdminNav({
  variant = "sidebar",
  counts = null,
}: Readonly<{ variant?: "sidebar" | "bar"; counts?: NavCounts }>) {
  const pathname = usePathname();

  return (
    <nav
      className={`${styles.nav} ${variant === "bar" ? styles.navBar : ""}`}
      aria-label="Operations"
    >
      {adminNavGroups.map((group) => (
        <div key={group.label} className={variant === "bar" ? styles.navGroupBar : styles.navGroup}>
          {variant === "sidebar" ? <p className={styles.navGroupLabel}>{group.label}</p> : null}
          {group.items.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            const value = item.count && counts ? counts[item.count] ?? 0 : 0;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`${styles.navItem} ${active ? styles.navItemActive : ""}`}
                aria-current={active ? "page" : undefined}
              >
                <AdminIcon name={item.icon} />
                <span>{item.label}</span>
                {value > 0 ? (
                  <span className={`${styles.navItemCount} ${styles.navItemCountHot}`}>{value}</span>
                ) : null}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
