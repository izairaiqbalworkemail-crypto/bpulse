import type { ReactNode } from "react";
import { Trail } from "@/components/Trail";
import s from "./studio.module.css";

/**
 * The shell every tool shares: breadcrumb, one kicker, one large title, one
 * paragraph, then the workbench the tool renders for itself.
 */
export function ToolPage({
  trail,
  path,
  kicker,
  title,
  lede,
  children,
}: Readonly<{
  trail: string;
  path: string;
  kicker: string;
  title: ReactNode;
  lede: ReactNode;
  children: ReactNode;
}>) {
  return (
    <div className={`bp-page ${s.tool}`}>
      <header className={`bp-shell ${s.head}`}>
        <Trail items={[{ name: trail }]} path={path} />
        <p className={s.eyebrow}>{kicker}</p>
        <h1 className={s.title}>{title}</h1>
        <p className={s.lede}>{lede}</p>
      </header>
      {children}
    </div>
  );
}
