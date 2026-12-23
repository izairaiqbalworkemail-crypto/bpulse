"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { findCapability } from "@/content/capabilities";
import { resolveOrigin } from "@/lib/intake/origin";
import { projects } from "@/content/projects";
import { specialists } from "@/content/specialists";
import { brand } from "@/config/brand";
import { Logo } from "@/components/Logo";
import { scrollToHero } from "@/lib/scroll-section";

const ease = [0.2, 0.7, 0.1, 1] as const;

/** The four destinations the bar carries. Everything else lives in the menu. */
const primary = [
  { label: "Work", href: "/work", count: String(projects.length) },
  { label: "People", href: "/team", count: String(specialists.length) },
  { label: "Capabilities", href: "/missions", count: "" },
  { label: "Products", href: "/products", count: "" },
] as const;

/** Every other public route, grouped the way a buyer looks for it. */
const menuGroups = [
  {
    label: "Engage",
    links: [
      { label: "Start a project", href: "/start" },
      { label: "Pricing", href: "/pricing" },
      { label: "How it works", href: "/how-it-works" },
      { label: "The Read", href: "/read" },
      { label: "The Check", href: "/check" },
      { label: "Second Chair", href: "/second-chair" },
    ],
  },
  {
    label: "Studio",
    links: [
      { label: "About", href: "/about" },
      { label: "The standard", href: "/standard" },
      { label: "Proof lab", href: "/lab" },
      { label: "Match", href: "/match" },
      { label: "Careers", href: "/careers" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    label: "Legal",
    links: [
      { label: "Legal", href: "/legal" },
      { label: "Where data goes", href: "/legal/data" },
      { label: "Terms", href: "/legal/terms" },
      { label: "Privacy", href: "/legal/privacy-policy" },
      { label: "Security", href: "/security" },
      { label: "Notices", href: "/notices" },
    ],
  },
] as const;

const FOCUS_TRAP_SELECTOR = "a[href], button:not([disabled])";

/**
 * The studio's clock. Clients abroad ask one question before any other:
 * when are you awake. This answers it, in the bar, from the visitor's own
 * device. It renders nothing until the browser has told us the time.
 */
function LahoreTime() {
  const [time, setTime] = useState<string | null>(null);
  useEffect(() => {
    const format = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Karachi",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const tick = () => setTime(format.format(new Date()));
    tick();
    const timer = window.setInterval(tick, 20_000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <p
      className="bp-nav-time"
      aria-label={time ? `Lahore time ${time}` : undefined}
    >
      <span>Lahore</span>
      <span className="bp-nav-time-value">{time ?? "--:--"}</span>
    </p>
  );
}

export function Masthead() {
  const pathname = usePathname();
  const [, section, slug] = pathname.split("/");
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
  const enquiry = (url: string) => pathname === "/" && url === "/start" ? "#start" :
    referral && ["/start", "/contact", "/read", "/check"].includes(url)
      ? url + "?" + new URLSearchParams(referral.origin)
      : url;
  const reduce = useReducedMotion();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const lastY = useRef(0);

  const close = () => setMenuOpen(false);
  const open = () => setMenuOpen(true);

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

  // A new page always starts with the menu shut.
  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setMenuOpen(false);
  }

  useEffect(() => {
    if (!menuOpen) return;
    const overlay = overlayRef.current;
    if (!overlay) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusables =
      overlay.querySelectorAll<HTMLElement>(FOCUS_TRAP_SELECTOR);
    (focusables[0] ?? overlay).focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        return;
      }
      if (event.key !== "Tab" || focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  function goHome(event: React.MouseEvent<HTMLAnchorElement>) {
    if (pathname !== "/") return;
    event.preventDefault();
    close();
    scrollToHero();
  }

  const barClass = [
    "bp-nav",
    pathname === "/" ? "bp-nav-home" : "",
    scrolled ? "is-scrolled" : "",
    hidden && !menuOpen ? "is-hidden" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>

      <header className={barClass}>
        <div className="bp-nav-bar">
          <Link
            href="/"
            onClick={goHome}
            className="bp-nav-mark"
            aria-label={`${brand.legalName}, home`}
          >
            <Logo className="bp-nav-glyph" />
            <span className="bp-nav-word">{brand.name}</span>
          </Link>

          <nav aria-label="Primary" className="bp-nav-links">
            {primary.map((item) => {
              const on =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={on ? "page" : undefined}
                  className={on ? "bp-nav-link is-on" : "bp-nav-link"}
                >
                  {item.label}
                  {item.count ? <sup>{item.count}</sup> : null}
                </Link>
              );
            })}
          </nav>

          <div className="bp-nav-end">
            <LahoreTime />
            <Link href={enquiry("/start")} className="bp-nav-cta">
              Start a project
            </Link>
            <button
              type="button"
              onClick={open}
              aria-expanded={menuOpen}
              aria-controls="site-menu"
              className="bp-nav-menu"
            >
              <span className="bp-nav-menu-word">Menu</span>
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
          <motion.div
            id="site-menu"
            ref={overlayRef}
            role="dialog"
            aria-modal="true"
            aria-label="Site menu"
            className="bp-menu"
            initial={reduce ? false : { clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)" }}
            exit={reduce ? undefined : { clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: 0.6, ease }}
          >
            <div className="bp-menu-bar">
              <Link
                href="/"
                onClick={goHome}
                className="bp-nav-mark"
                aria-label={`${brand.legalName}, home`}
              >
                <Logo className="bp-nav-glyph" />
                <span className="bp-nav-word">{brand.name}</span>
              </Link>
              <button type="button" onClick={close} className="bp-menu-close">
                Close
              </button>
            </div>

            <div className="bp-menu-body">
              <nav aria-label="Main" className="bp-menu-primary">
                {primary.map((item, i) => (
                  <motion.div
                    key={item.href}
                    className="bp-menu-big-wrap"
                    initial={reduce ? false : { y: "105%" }}
                    animate={{ y: 0 }}
                    transition={{
                      duration: 0.7,
                      ease,
                      delay: reduce ? 0 : 0.12 + i * 0.05,
                    }}
                  >
                    <Link
                      href={item.href}
                      onClick={close}
                      className="bp-menu-big"
                    >
                      {item.label}
                      {item.count ? <sup>{item.count}</sup> : null}
                    </Link>
                  </motion.div>
                ))}
              </nav>

              <motion.div
                className="bp-menu-side"
                initial={reduce ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease, delay: reduce ? 0 : 0.3 }}
              >
                <div className="bp-menu-groups">
                  {menuGroups.map((group) => (
                    <nav
                      key={group.label}
                      aria-label={group.label}
                      className="bp-menu-group"
                    >
                      <p className="bp-menu-label">{group.label}</p>
                      <ul>
                        {group.links.map((link) => (
                          <li key={link.href}>
                            <Link href={enquiry(link.href)} onClick={close}>
                              {link.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </nav>
                  ))}
                </div>

                <div className="bp-menu-foot">
                  <Link
                    href={enquiry("/start")}
                    onClick={close}
                    className="bp-btn bp-btn-pulse"
                  >
                    Start a project
                    <span className="bp-btn-arrow" aria-hidden="true">
                      →
                    </span>
                  </Link>
                  <a
                    href={`mailto:${brand.contact.email}`}
                    className="bp-menu-mail"
                  >
                    {brand.contact.email}
                  </a>
                </div>
              </motion.div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
