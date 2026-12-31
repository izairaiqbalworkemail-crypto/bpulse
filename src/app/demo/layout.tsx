import type { ReactNode } from "react";
import { demoBanner } from "@/content/demo";
import { DemoAnalytics } from "@/components/analytics/DemoAnalytics";
import { DemoNav } from "./DemoNav";
import s from "./demo.module.css";

export default function DemoLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`bp-workspace ${s.frame}`}>
      <DemoAnalytics />
      <h1 className="bp-demo-title">{demoBanner}</h1>
      <DemoNav />
      {children}
    </div>
  );
}
