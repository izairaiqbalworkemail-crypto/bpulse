"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useRef } from "react";
import { Icon, type IconName } from "./Icon";
import { SignOut } from "@/app/workspace/SignOut";
import s from "@/app/workspace/workspace.module.css";

type Project = { id: string; name: string; readyDeliverables: number };
type Props = { projects: Project[]; unread: number; notifications: number; mobile?: boolean };
const sections: [string, string, IconName][] = [
  ["", "Project overview", "project"],
  ["updates", "Updates", "updates"],
  ["roadmap", "Roadmap", "roadmap"],
  ["deliverables", "Deliverables", "delivery"],
  ["documents", "Documents", "documents"],
  ["decisions", "Decisions", "decisions"],
  ["handbook", "Handbook", "handbook"],
  ["handover", "Handover", "handover"],
];

export function AppNav({ projects, unread, notifications, mobile }: Props) {
  const path = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const project = projects.find((item) => path.startsWith("/workspace/projects/" + item.id)) || projects[0];
  const base = project && "/workspace/projects/" + project.id;
  function entry(href: string, label: string, icon: IconName, count = 0) {
    const active = path === href || (href === "/workspace/requests" && path.startsWith(href + "/"));
    return (
      <Link
        key={href}
        href={href}
        onClick={() => dialog.current?.close()}
        aria-current={active ? "page" : undefined}
        className={`${s.navItem} ${active ? s.navItemActive : ""}`}
      >
        <Icon name={icon} />
        {label}
        {count > 0 && <span className={s.navItemUnread}>{count}</span>}
      </Link>
    );
  }
  const nav = (
    <nav className={s.nav} aria-label="Workspace">
      <p className={s.navLabel}>Workspace</p>
      {entry("/workspace", "Overview", "overview")}
      {entry("/workspace/projects", "Projects", "project")}
      {entry("/workspace/requests", "Requests", "message", unread)}
      {entry("/workspace/notifications", "Notifications", "bell", notifications)}
      {project && (
        <details open className={s.navGroup}>
          <summary>
            Current project <Icon name="chevron" />
          </summary>
          {projects.length > 1 && (
            <select
              aria-label="Switch project"
              className={s.switcher}
              value={project.id}
              onChange={(event) => {
                dialog.current?.close();
                router.push("/workspace/projects/" + event.target.value);
              }}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.readyDeliverables ? " · Review" : ""}
                </option>
              ))}
            </select>
          )}
          {sections.map(([segment, label, icon]) =>
            entry(
              base + (segment ? "/" + segment : ""),
              label,
              icon,
              segment === "deliverables" ? project.readyDeliverables : 0
            )
          )}
        </details>
      )}
      <details open={path === "/workspace/account"} className={s.navGroup}>
        <summary>
          Account <Icon name="chevron" />
        </summary>
        {entry("/workspace/account", "Profile", "account")}
        {entry("/workspace/account#preferences", "Preferences", "bell")}
        {entry("/workspace/account#security", "Security", "check")}
      </details>
      <a className={s.navItem} href="/contact">
        <Icon name="plus" />
        New request
      </a>
    </nav>
  );
  if (!mobile) return nav;
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        className={s.menuTrigger}
        onClick={() => dialog.current?.showModal()}
      >
        {unread + notifications > 0 && <span className={s.navItemUnread}>{unread + notifications}</span>}
        Menu
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
          <path stroke="currentColor" strokeWidth="1.6" d="M1 4h16M1 9h16M1 14h16" />
        </svg>
      </button>
      <dialog ref={dialog} aria-label="Workspace navigation" className={s.mobileDrawer}>
        <div>
          <SignOut />
          <button type="button" className={s.menuTrigger} onClick={() => dialog.current?.close()}>
            Close ×
          </button>
        </div>
        {nav}
      </dialog>
    </>
  );
}
