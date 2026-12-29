import { useEffect, useState, type ReactNode } from "react";

import { Icon, type IconName } from "./icons";
import { cx, Eyebrow } from "./primitives";
import { Menu, type MenuItem, useFocusTrap } from "./overlays";

export type NavItem = {
  key: string;
  label: string;
  icon: IconName;
  badge?: number;
  group?: string;
};

export type Account = {
  name: string;
  meta: string;
  initials: string;
  items: MenuItem[];
};

/**
 * The shared application frame. One rail, one content column, one account
 * menu — so the customer workspace and the staff studio feel like the same
 * product rather than two tools.
 */
export function AppShell({
  brand,
  brandCaption,
  nav,
  active,
  onNavigate,
  account,
  children,
  topbar,
  railHeader,
}: {
  brand: string;
  brandCaption: string;
  nav: NavItem[];
  active: string;
  onNavigate: (key: string) => void;
  account: Account;
  children: ReactNode;
  topbar?: ReactNode;
  /** A control that sits between the brand and the navigation. */
  railHeader?: ReactNode;
}) {
  const [drawer, setDrawer] = useState(false);
  const drawerRef = useFocusTrap(drawer, () => setDrawer(false));

  const groups: Array<{ name: string; items: NavItem[] }> = [];
  for (const item of nav) {
    const name = item.group ?? "";
    const existing = groups.find((group) => group.name === name);
    if (existing) existing.items.push(item);
    else groups.push({ name, items: [item] });
  }

  const navList = (
    <nav className="rail__nav" aria-label="Primary">
      {groups.map((group) => (
        <div key={group.name || "main"} className="rail__group">
          {group.name ? <p className="rail__group-label">{group.name}</p> : null}
          <ul className="rail__list">
            {group.items.map((item) => (
              <li key={item.key}>
                <button
                  type="button"
                  className={cx("rail__item", active === item.key && "is-active")}
                  aria-current={active === item.key ? "page" : undefined}
                  onClick={() => {
                    onNavigate(item.key);
                    setDrawer(false);
                  }}
                >
                  <Icon name={item.icon} size={17} />
                  <span className="rail__item-label">{item.label}</span>
                  {item.badge ? <span className="rail__badge">{item.badge > 99 ? "99+" : item.badge}</span> : null}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );

  const brand_ = (
    <div className="rail__brand">
      <span className="rail__mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M4 17V7l8 10V7l8 10" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span className="rail__brand-text">
        <span className="rail__brand-name">{brand}</span>
        <span className="rail__brand-caption">{brandCaption}</span>
      </span>
    </div>
  );

  return (
    <div className="app">
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <aside className="rail">
        {brand_}
        {railHeader}
        {navList}
        <div className="rail__foot">
          <AccountButton account={account} />
        </div>
      </aside>

      <div className="app__body">
        <header className="topbar">
          <div className="topbar__left">
            <button
              type="button"
              className="topbar__menu"
              aria-label="Open navigation"
              aria-expanded={drawer}
              onClick={() => setDrawer(true)}
            >
              <Icon name="menu" size={18} />
            </button>
            <span className="topbar__brand">{brand}</span>
          </div>
          <div className="topbar__right">
            {topbar}
            <span className="topbar__account">
              <AccountButton account={account} compact />
            </span>
          </div>
        </header>

        <main className="main" id="main" tabIndex={-1}>
          {children}
        </main>
      </div>

      {drawer ? (
        <div className="drawer" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setDrawer(false)}>
          <div className="drawer__panel" role="dialog" aria-modal="true" aria-label="Navigation" ref={drawerRef} tabIndex={-1}>
            <div className="drawer__head">
              {brand_}
              <button type="button" className="topbar__menu" aria-label="Close navigation" onClick={() => setDrawer(false)}>
                <Icon name="close" size={17} />
              </button>
            </div>
            {railHeader}
            {navList}
            <div className="drawer__foot">
              <AccountButton account={account} />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function AccountButton({ account, compact }: { account: Account; compact?: boolean }) {
  return (
    <div className={cx("account", compact && "account--compact")}>
      <span className="account__avatar" aria-hidden="true">
        {account.initials}
      </span>
      <span className="account__text">
        <span className="account__name">{account.name}</span>
        <span className="account__meta">{account.meta}</span>
      </span>
      <Menu label="Account actions" items={account.items} />
    </div>
  );
}

/** The page masthead: eyebrow, title, description, and one action row. */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  meta,
  compact,
}: {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  meta?: ReactNode;
  /** On a small screen the description gives way to the content it introduces. */
  compact?: boolean;
}) {
  return (
    <header className={compact ? "page-head page-head--compact" : "page-head"}>
      <div className="page-head__text">
        {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
        <h1 className="page-head__title">{title}</h1>
        {description ? <p className="page-head__desc">{description}</p> : null}
        {meta ? <div className="page-head__meta">{meta}</div> : null}
      </div>
      {actions ? <div className="page-head__actions">{actions}</div> : null}
    </header>
  );
}
