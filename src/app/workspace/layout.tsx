import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import styles from "./workspace.module.css";

export const metadata: Metadata = {
  title:"Client workspace",robots:{index:false,follow:false,nocache:true},referrer:"no-referrer",
};

export default function WorkspaceLayout({children}:{children:React.ReactNode}) {
  return <div className={styles.page}>
    <header className={styles.header}>
      <Link href="/" aria-label="Breakthrough Pulse home"><Logo/>bpulse</Link>
      <span>Client workspace</span>
    </header>
    {children}
  </div>;
}
