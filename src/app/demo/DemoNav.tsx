"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { demoViews } from "@/content/demo";
import s from "./demo.module.css";

export function DemoNav() {
  const current = usePathname();
  return (
    <nav aria-label="Demo views" className={s.navigation}>
      <div className="grid-container">
        {demoViews.map(({ slug, label }) => {
          const href = slug === "overview" ? "/demo" : "/demo/" + slug;
          return (
            <Link
              key={slug}
              href={href}
              aria-current={current === href ? "page" : undefined}
            >
              {label}
            </Link>
          );
        })}
        <Link href="/read">
          Free review <span aria-hidden="true">→</span>
        </Link>
      </div>
    </nav>
  );
}
