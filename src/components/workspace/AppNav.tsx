"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { Icon, type IconName } from "./Icon";

import s from "@/app/workspace/workspace.module.css";

type Project = { id: string; name: string; readyDeliverables: number };
type Props = { projects: Project[]; unread: number; notifications: number };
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

export function AppNav({ projects, unread, notifications }: Props) {
  const path = usePathname();

  const router = useRouter();
  const project =
    projects.find((item) =>
      path.startsWith("/workspace/projects/" + item.id)
    ) || projects[0];
  const base = project && "/workspace/projects/" + project.id;
  function entry(href: string, label: string, icon: IconName, count = 0) {
    const active =
      path === href ||
      (href === "/workspace/requests" && path.startsWith(href + "/"));
    return (
      <Link
        key={href}
        href={href}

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
      {entry("/workspace", "Today", "overview")}
      {entry("/workspace/inbox", "Inbox", "message", unread)}
      {entry("/workspace/requests", "Requests", "requests")}
      {entry("/workspace/projects", "Projects", "project")}
      {entry(
        "/workspace/notifications",
        "Notifications",
        "bell",
        notifications
      )}
      {project && (
        <details open className={s.navGroup}>
          <summary>
            Current project <Icon name="chevron" />
          </summary>
          {projects.length === 1 ? (
            <p className={s.singleProject}>{project.name}</p>
          ) : (
            <select
              aria-label="Switch project"
              className={s.switcher}
              value={project.id}
              onChange={(event) => {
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
          Settings <Icon name="chevron" />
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
  return nav;
}
