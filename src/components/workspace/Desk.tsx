"use client";
import { DraftProvider } from "./Drafts";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { Icon } from "./Icon";
import { adminNav } from "@/components/admin/navItems";
import s from "./Desk.module.css";

type Props = {
  admin?: boolean;
  identity: string;
  initials: string;
  nav: ReactNode;
  logout: ReactNode;
  children: ReactNode;
  content: string;
  projects: { id: string; name: string }[];
  alerts: number;
};
const personal = [
  ["", "Today"],
  ["/inbox", "Inbox"],
  ["/projects", "Projects"],
  ["/requests", "Requests"],
  ["/notifications", "Notifications"],
  ["/account", "Settings"],
  ["/account#preferences", "Preferences"],
  ["/account#security", "Security"],
];
export function Desk({
  admin,
  identity,
  initials,
  nav,
  logout,
  children,
  content,
  projects,
  alerts,
}: Props) {
  const pathname = usePathname();
  const home = admin ? "/admin" : "/workspace";
  const [small, setSmall] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState("");
  const [q, setQ] = useState("");
  const [index, setIndex] = useState(0);
  const search = useRef<HTMLInputElement>(null);
  const project = projects.find((p) =>
    pathname.startsWith(home + "/projects/" + p.id)
  );
  const links = admin
    ? adminNav.map(({ href, label }) => ({ href, label }))
    : personal.map(([suffix, label]) => ({ href: home + suffix, label }));
  const sections = admin
    ? [
        "updates",
        "milestones",
        "deliverables",
        "documents",
        "decisions",
        "handbook",
        "handover",
        "people",
      ]
    : [
        "updates",
        "roadmap",
        "deliverables",
        "documents",
        "decisions",
        "handbook",
        "handover",
      ];
  const destinations = projects.map((p) => ({
    href: home + "/projects/" + p.id,
    label: p.name,
    detail: "Project",
  }));
  const base = project ?? (admin ? undefined : projects[0]);
  const options: { href: string; label: string; detail?: string }[] =
    mode === "projects"
      ? destinations
      : [
          ...links,
          ...destinations,
          ...(admin ? (base ? [base] : []) : projects).flatMap((base) =>
            sections.map((section) => ({
              href: home + "/projects/" + base.id + "/" + section,
              label: section[0].toUpperCase() + section.slice(1),
              detail: base.name,
            }))
          ),
          ...(admin ? [] : [{ href: "/contact", label: "New request" }]),
        ];
  const results = options.filter((row) =>
    (row.label + " " + (row.detail ?? ""))
      .toLowerCase()
      .includes(q.trim().toLowerCase())
  );
  function show(which: string) {
    setQ("");
    setIndex(0);
    setMode(which);
    modal.current?.showModal();
    requestAnimationFrame(() => search.current?.focus());
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === "k" &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        show("search");
      }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    modal.current?.close();
  }, [pathname]);
  const workspace = admin ? "Operations" : "Workspace";
  const alertHref =
    home + (admin ? "/conversations?filter=unread" : "/notifications");
  const label =
    links.find((item) => item.href === pathname)?.label ??
    (project
      ? pathname.split("/")[4] || "Project"
      : pathname.includes("/requests/")
        ? "Request"
        : pathname.includes("/clients/")
          ? "Client"
          : "Conversation");
  const logo = (
    <Link className={s.logo} href={home}>
      <Logo />
      bpulse
    </Link>
  );
  const profile = (
    <div className={s.profile}>
      <button onClick={() => show("account")} title="Account menu">
        <span>{initials}</span>
        <b>{identity}</b>
      </button>
      {logout}
    </div>
  );
  const find = (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <circle cx="10" cy="10" r="7" />
      <path d="m15 15 6 6" />
    </svg>
  );
  return (
    <div className={s.desk} data-small={small}>
      <aside className={s.rail}>
        {logo}
        <div className={s.scroll}>{nav}</div>
        {profile}
      </aside>
      {small && (
        <nav className={s.compact} aria-label="Quick navigation">
          <Link href={home} aria-label="bpulse home">
            <Logo />
          </Link>
          {(
            [
              [home, admin ? "Overview" : "Today", "overview"],
              [home + "/projects", "Projects", "project"],
              [
                admin ? "/admin/conversations" : "/workspace/inbox",
                admin ? "Conversations" : "Inbox",
                "message",
              ],
              [
                admin ? "/admin/inbox" : "/workspace/notifications",
                admin ? "Inbox" : "Notifications",
                "bell",
              ],
              [
                admin ? "/admin/clients" : "/workspace/account",
                admin ? "Clients" : "Account",
                "account",
              ],
            ] as const
          ).map(([href, title, icon]) => (
            <Link
              key={href}
              href={href}
              aria-label={title}
              title={title}
              aria-current={pathname === href ? "page" : undefined}
            >
              <Icon name={icon} />
            </Link>
          ))}
        </nav>
      )}
      <div className={s.body}>
        <header className={s.bar}>
          <button
            className={s.toggle}
            type="button"
            onClick={() => setSmall(!small)}
            aria-expanded={!small}
            aria-label={small ? "Expand sidebar" : "Collapse sidebar"}
            title={small ? "Expand sidebar" : "Collapse sidebar"}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <rect x="2" y="4" width="20" height="16" rx="3" />
              <path d="M9 4v16" />
            </svg>
          </button>
          <button
            className={s.menu}
            aria-label="Menu"
            onClick={() => show("menu")}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <path d="M3 5h18M3 12h18M3 19h18" />
            </svg>
          </button>
          <div className={s.context}>
            {projects.length ? (
              <button onClick={() => show("projects")} title="Switch project">
                {project?.name ?? workspace}
                <Icon name="chevron" />
              </button>
            ) : (
              <Link href={home}>{workspace}</Link>
            )}
            <span>/</span>
            <strong>{label}</strong>
          </div>
          <button
            className={s.search}
            title="Search pages and projects"
            aria-keyshortcuts="Meta+k Control+k"
            onClick={() => show("search")}
          >
            {find}
            <span>Search</span>
            <span className={s.accessible}>Search pages and projects</span>
            <kbd>⌘ K</kbd>
          </button>
          <Link
            className={s.alert}
            href={alertHref}
            aria-label={
              (admin ? "Unread conversations" : "Notifications") + ", " + alerts
            }
          >
            <Icon name={admin ? "message" : "bell"} />
            {alerts > 0 && <b>{alerts}</b>}
          </Link>
          <button
            className={s.avatar}
            onClick={() => show("account")}
            aria-label={initials + " · Open account"}
          >
            {initials}
          </button>
        </header>
        <main className={content} id="main">
          <DraftProvider key={identity}>{children}</DraftProvider>
        </main>
      </div>
      <dialog
        onClose={() => setMode("")}
        className={s.dialog}
        ref={modal}
        data-mode={mode}
        aria-label={
          mode === "menu"
            ? workspace + " navigation"
            : mode === "account"
              ? "Account"
              : mode === "projects"
                ? "Switch project"
                : "Search pages and projects"
        }
        onClick={(e) => {
          if (
            e.target === modal.current ||
            (e.target as HTMLElement).closest("a")
          )
            modal.current?.close();
        }}
      >
        <div>
          <header>
            {!mode ? null : mode === "menu" ? (
              logo
            ) : (
              <strong>
                {mode === "account"
                  ? "Account"
                  : mode === "projects"
                    ? "Switch project"
                    : "Jump to"}
              </strong>
            )}
            <button
              onClick={() => modal.current?.close()}
              aria-label="Close dialog"
            >
              ×
            </button>
          </header>
          {!mode ? null : mode === "menu" ? (
            <>
              {nav}
              <div className={s.sign}>{logout}</div>
            </>
          ) : mode === "account" ? (
            <div className={s.account}>
              <p>{identity}</p>
              {!admin &&
                personal.slice(5).map(([suffix, title]) => (
                  <Link key={suffix} href={home + suffix}>
                    {title}
                    <Icon name="arrow" />
                  </Link>
                ))}
              {logout}
            </div>
          ) : (
            <>
              <label className={s.filter}>
                {find}
                <input
                  aria-label="Find a page or project"
                  ref={search}
                  type="search"
                  placeholder={
                    mode === "projects"
                      ? "Find a project"
                      : "Find a page or project"
                  }
                  value={q}
                  onChange={(e) => {
                    setQ(e.target.value);
                    setIndex(0);
                  }}
                  onKeyDown={(e) => {
                    if (!results.length) return;
                    if (e.key === "Enter") {
                      e.preventDefault();
                      document.getElementById("jump-" + index)?.click();
                    }
                    if (["ArrowUp", "ArrowDown"].includes(e.key)) {
                      e.preventDefault();
                      const n =
                        (index +
                          (e.key === "ArrowUp" ? -1 : 1) +
                          results.length) %
                        results.length;
                      setIndex(n);
                      document
                        .getElementById("jump-" + n)
                        ?.scrollIntoView({ block: "nearest" });
                    }
                  }}
                />
              </label>
              <div className={s.results}>
                {results.map((row, i) => (
                  <Link
                    prefetch={false}
                    key={row.href}
                    id={"jump-" + i}
                    href={row.href}
                    data-active={index === i}
                  >
                    <Icon name={row.detail ? "project" : "arrow"} />
                    {row.label}
                    <small>{row.detail}</small>
                  </Link>
                ))}
                {!results.length && (
                  <p role="status">No matches. Try a shorter name.</p>
                )}
              </div>
              <footer>↑ ↓ Navigate · Enter Open · Esc Close</footer>
            </>
          )}
        </div>
      </dialog>
    </div>
  );
}
