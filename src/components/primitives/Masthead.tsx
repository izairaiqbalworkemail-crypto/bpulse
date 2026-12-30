"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence } from "motion/react";
import { findCapability } from "@/content/capabilities";
import { resolveOrigin } from "@/lib/intake/origin";
import { brand } from "@/config/brand";
import { Logo } from "@/components/Logo";
import { scrollToHero } from "@/lib/scroll-section";
import { ArrowIcon, ChevronIcon, SearchIcon } from "@/components/pulse/nav/icons";
import { MobileMenu } from "@/components/pulse/nav/MobileMenu";
import { ServicesPanel, WorkPanel } from "@/components/pulse/nav/Panels";
import { itemOwnsPath, navItems } from "@/components/pulse/nav/model";
import { loadSearchIndex } from "@/components/pulse/nav/searchIndex";

/** The dialog is only fetched when somebody asks to search. */
const SearchDialog = dynamic(
  () => import("@/components/pulse/nav/SearchDialog"),
  { ssr: false }
);

/** Hover intent: long enough to cross the bar without opening everything. */
const OPEN_DELAY = 110;
const SWITCH_DELAY = 60;
const CLOSE_DELAY = 220;

export function Masthead() {
  const pathname = usePathname();
  const [, section, slug] = pathname.split("/");
  // Keep the initial careers visit focused on the opening and the portraits.
  const prefetch = section === "careers" ? false : undefined;
  const key =
    section === "work"
      ? "project"
      : section === "team" || section === "direct"
        ? "person"
        : section === "missions"
          ? findCapability(slug)
            ? "capability"
            : "mission"
          : undefined;
  const referral = key && slug ? resolveOrigin({ [key]: slug }) : undefined;
  const enquiry = (url: string) =>
    referral && ["/start", "/contact", "/read", "/check"].includes(url)
      ? url + "?" + new URLSearchParams(referral.origin)
      : url;

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [panel, setPanel] = useState<string | null>(null);
  /** A panel opened by click or key stays until it is dismissed. */
  const [pinned, setPinned] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const lastY = useRef(0);
  const intent = useRef<number | undefined>(undefined);

  const closeMenu = () => setMenuOpen(false);
  const closeSearch = () => setSearchOpen(false);

  const cancelIntent = () => window.clearTimeout(intent.current);
  const closePanel = useCallback(() => {
    window.clearTimeout(intent.current);
    setPanel(null);
    setPinned(false);
  }, []);
  const hoverTo = (id: string | null, delay: number) => {
    cancelIntent();
    intent.current = window.setTimeout(() => {
      setPanel(id);
      if (!id) setPinned(false);
    }, delay);
  };
  /** Pointer left for somewhere that is not a panel. Pinned panels stay. */
  const hoverAway = (event: React.PointerEvent) => {
    if (event.pointerType !== "mouse" || pinned) return;
    hoverTo(null, CLOSE_DELAY);
  };

  // The bar steps aside while you read down, and returns the moment you turn back.
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 12);
      if (y < 120) setHidden(false);
      else if (y > lastY.current + 6) setHidden(true);
      else if (y < lastY.current - 6) setHidden(false);
      lastY.current = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // A new page always starts with everything shut.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setMenuOpen(false);
    setSearchOpen(false);
    setPanel(null);
    setPinned(false);
  }

  // Search opens from anywhere: "/" when not typing, Cmd or Ctrl with K always.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const combo =
        (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k";
      const target = event.target as HTMLElement | null;
      const typing =
        target?.isContentEditable ||
        ["INPUT", "TEXTAREA", "SELECT"].includes(target?.tagName ?? "");
      const slash =
        event.key === "/" &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !typing;
      if (!combo && !slash) return;
      event.preventDefault();
      setMenuOpen(false);
      setPanel(null);
      setPinned(false);
      setSearchOpen((open) => (combo ? !open : true));
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // While a panel is open: Escape closes it and hands focus back to its
  // trigger; a press anywhere outside the bar closes it too.
  useEffect(() => {
    if (!panel) return;
    const header = headerRef.current;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const item = header?.querySelector(`[data-item="${panel}"]`);
      if (item?.contains(document.activeElement))
        item.querySelector<HTMLElement>("button")?.focus();
      closePanel();
    };
    const onPress = (event: PointerEvent) => {
      if (!header?.contains(event.target as Node)) closePanel();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPress);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPress);
    };
  }, [panel, closePanel]);

  useEffect(() => () => window.clearTimeout(intent.current), []);

  function goHome(event: React.MouseEvent<HTMLAnchorElement>) {
    closePanel();
    if (pathname !== "/") return;
    event.preventDefault();
    closeMenu();
    scrollToHero();
  }

  function openSearch() {
    closeMenu();
    closePanel();
    setSearchOpen(true);
  }

  /** Arrow down on a panel's link or its toggle opens it and steps inside. */
  function onItemKey(event: React.KeyboardEvent<HTMLElement>, id: string) {
    if (event.key !== "ArrowDown") return;
    event.preventDefault();
    cancelIntent();
    setPanel(id);
    setPinned(true);
    const item = event.currentTarget.closest("[data-item]");
    // The panel becomes focusable once it is shown, a frame from now.
    window.requestAnimationFrame(() =>
      window.requestAnimationFrame(() =>
        item?.querySelector<HTMLElement>(".bp-nav-sheet a")?.focus()
      )
    );
  }

  const barClass = [
    "bp-nav",
    pathname === "/" ? "bp-nav-home" : "",
    scrolled ? "is-scrolled" : "",
    hidden && !menuOpen && !panel ? "is-hidden" : "",
    panel ? "has-panel" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>

      <header ref={headerRef} className={barClass}>
        <div className="bp-nav-bar">
          <Link
            href="/"
            prefetch={prefetch}
            onClick={goHome}
            className="bp-nav-mark"
            aria-label={`${brand.name}, ${brand.legalName}, home`}
          >
            <Logo className="bp-nav-glyph" />
            <span className="bp-nav-word">{brand.name}</span>
          </Link>

          <nav aria-label="Primary" className="bp-nav-links">
            <ul>
              {navItems.map((item) => {
                const on = itemOwnsPath(item, pathname);
                const link = (
                  <Link
                    href={item.href}
                    prefetch={prefetch}
                    aria-current={pathname === item.href ? "page" : undefined}
                    onClick={closePanel}
                    onKeyDown={
                      item.panel ? (event) => onItemKey(event, item.id) : undefined
                    }
                    className={on ? "bp-nav-link is-on" : "bp-nav-link"}
                  >
                    {item.label}
                  </Link>
                );
                if (!item.panel) return <li key={item.id}>{link}</li>;

                const open = panel === item.id;
                const sheetId = `site-nav-${item.id}`;
                return (
                  <li
                    key={item.id}
                    data-item={item.id}
                    data-open={open}
                    className="bp-nav-item"
                    onPointerEnter={(event) => {
                      if (event.pointerType !== "mouse") return;
                      if (open) cancelIntent();
                      else hoverTo(item.id, panel ? SWITCH_DELAY : OPEN_DELAY);
                    }}
                    onPointerLeave={hoverAway}
                    onBlur={(event) => {
                      if (!open || event.currentTarget.contains(event.relatedTarget))
                        return;
                      closePanel();
                    }}
                  >
                    {link}
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-controls={sheetId}
                      aria-label={`${item.label} menu`}
                      onClick={() => {
                        cancelIntent();
                        if (open && pinned) {
                          closePanel();
                        } else {
                          setPanel(item.id);
                          setPinned(true);
                        }
                      }}
                      onKeyDown={(event) => onItemKey(event, item.id)}
                      className="bp-nav-more"
                    >
                      <ChevronIcon />
                    </button>
                    <div
                      id={sheetId}
                      role="region"
                      aria-label={item.label}
                      data-open={open}
                      inert={!open}
                      className="bp-nav-sheet"
                    >
                      {item.panel === "work" ? (
                        <WorkPanel onNavigate={closePanel} />
                      ) : (
                        <ServicesPanel onNavigate={closePanel} />
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="bp-nav-end">
            <button
              type="button"
              onClick={openSearch}
              onPointerEnter={() => void loadSearchIndex().catch(() => {})}
              onFocus={() => void loadSearchIndex().catch(() => {})}
              aria-haspopup="dialog"
              aria-keyshortcuts="/ Meta+K Control+K"
              className="bp-nav-search"
            >
              <SearchIcon />
              <span className="bp-vh">Search</span>
            </button>
            <Link href={enquiry("/start")} prefetch={prefetch} className="bp-nav-cta">
              Start a project
              <i aria-hidden="true">
                <ArrowIcon />
              </i>
            </Link>
            <button
              type="button"
              onClick={() => {
                closePanel();
                setMenuOpen(true);
              }}
              aria-haspopup="dialog"
              aria-expanded={menuOpen}
              aria-controls="site-menu"
              className="bp-nav-menu"
            >
              <span className="bp-vh">Menu</span>
              <span className="bp-nav-menu-icon" aria-hidden="true">
                <span />
                <span />
              </span>
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen ? (
          <MobileMenu
            key="menu"
            pathname={pathname}
            onClose={closeMenu}
            onSearch={openSearch}
            onHome={goHome}
            enquiry={enquiry}
          />
        ) : null}
      </AnimatePresence>

      {searchOpen ? (
        <SearchDialog
          onClose={closeSearch}
          startHref={enquiry("/start")}
          contactHref={enquiry("/contact")}
        />
      ) : null}
    </>
  );
}
