"use client";

import type { ReactNode } from "react";
import { trackGaProductClick } from "@/lib/analytics/ga";

export function ProductLink({
  href,
  className,
  children,
  target = "_blank",
  rel = "noopener noreferrer",
}: Readonly<{
  href: string;
  className?: string;
  children: ReactNode;
  target?: string;
  rel?: string;
}>) {
  return (
    <a
      href={href}
      {...(target ? { target } : {})}
      {...(rel ? { rel } : {})}
      className={className}
      onClick={() => {
        trackGaProductClick(href);
      }}
    >
      {children}
    </a>
  );
}
