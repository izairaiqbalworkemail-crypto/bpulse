import Link from "next/link";
import { BreadcrumbJsonLd } from "@/lib/JsonLd";
import { brand } from "@/config/brand";
import styles from "./Trail.module.css";

export type TrailItem = { name: string; href?: string };

/**
 * The visible breadcrumb trail and its `BreadcrumbList` markup, from one list.
 * The last item is the page itself and is not a link. The trail starts at the
 * homepage so every page has one hop to the root.
 */
export function Trail({
  items,
  label,
  path,
}: {
  items: TrailItem[];
  label?: string;
  /** Canonical path of the current page, used for the last breadcrumb URL. */
  path?: string;
}) {
  const trail = [
    { name: "Home", href: brand.url },
    ...items.map((item) => ({
      ...item,
      href: item.href ?? (item.name === "Home" ? brand.url : undefined),
    })),
  ];

  return (
    <nav aria-label="Breadcrumb" className={styles.trail}>
      <ol>
        {trail.map((item, index) => (
          <li key={`${item.name}-${index}`}>
            {item.href && index < trail.length - 1 ? (
              <Link href={item.href}>{item.name}</Link>
            ) : (
              <span aria-current="page">{item.name}</span>
            )}
          </li>
        ))}
      </ol>
      {label ? <span className={styles.label}>{label}</span> : null}
      <BreadcrumbJsonLd
        items={trail.map((item, index) => ({
          name: item.name,
          url:
            item.href ??
            (path
              ? `${brand.url}${path === "/" ? "" : path}`
              : `${brand.url}/#${index}`),
        }))}
      />
    </nav>
  );
}