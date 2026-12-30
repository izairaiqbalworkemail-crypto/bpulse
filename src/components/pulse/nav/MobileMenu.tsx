"use client";

import { useRef, type CSSProperties } from "react";
import Link from "next/link";
import { motion, useIsPresent, useReducedMotion } from "motion/react";
import { brand } from "@/config/brand";
import { Logo } from "@/components/Logo";
import { ArrowIcon, CloseIcon, OpenIcon, SearchIcon } from "./icons";
import { itemOwnsPath, menuQuiet, navItems } from "./model";
import { useDialog } from "./useDialog";

const ease = [0.2, 0.7, 0.1, 1] as const;
const order = (index: number) => ({ "--i": index }) as CSSProperties;

/**
 * The small-screen menu: search, the bar's five destinations set large, one
 * quiet line for the rest, and the primary action.
 */
export function MobileMenu({
  pathname,
  onClose,
  onSearch,
  onHome,
  enquiry,
}: {
  pathname: string;
  onClose: () => void;
  onSearch: () => void;
  onHome: (event: React.MouseEvent<HTMLAnchorElement>) => void;
  enquiry: (href: string) => string;
}) {
  const reduce = useReducedMotion();
  const surface = useRef<HTMLDivElement>(null);

  // Released the moment the menu is dismissed, not when its exit finishes,
  // so whatever opens next owns focus and the scroll lock.
  const present = useIsPresent();
  useDialog(surface, present, onClose);

  return (
    <motion.div
      id="site-menu"
      ref={surface}
      role="dialog"
      aria-modal="true"
      aria-label="Site menu"
      tabIndex={-1}
      className="bp-menu"
      initial={reduce ? false : { opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduce ? undefined : { opacity: 0, y: -8 }}
      transition={{ duration: 0.32, ease }}
    >
      <div className="bp-menu-bar">
        <Link
          href="/"
          onClick={onHome}
          className="bp-nav-mark"
          aria-label={`${brand.name}, ${brand.legalName}, home`}
        >
          <Logo className="bp-nav-glyph" />
          <span className="bp-nav-word">{brand.name}</span>
        </Link>
        <button type="button" onClick={onClose} className="bp-menu-close">
          <CloseIcon />
          <span className="bp-vh">Close menu</span>
        </button>
      </div>

      <div className="bp-menu-body">
        <button type="button" onClick={onSearch} className="bp-menu-search">
          <SearchIcon />
          Search projects, people, technology
        </button>

        <nav aria-label="Main">
          <ul className="bp-menu-list">
            {navItems.map((item, index) => (
              <li key={item.id} style={order(index)}>
                <Link
                  href={item.href}
                  onClick={onClose}
                  aria-current={itemOwnsPath(item, pathname) ? "page" : undefined}
                  className="bp-menu-row"
                >
                  {item.label}
                  <i aria-hidden="true">
                    <OpenIcon />
                  </i>
                </Link>
              </li>
            ))}
          </ul>
          <ul className="bp-menu-quiet" style={order(navItems.length)}>
            {menuQuiet.map((link) => (
              <li key={link.href}>
                <Link href={enquiry(link.href)} onClick={onClose}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="bp-menu-foot">
        <Link href={enquiry("/start")} onClick={onClose} className="bp-menu-cta">
          Start a project
          <i aria-hidden="true">
            <ArrowIcon />
          </i>
        </Link>
        <a href={`mailto:${brand.contact.email}`} className="bp-menu-mail">
          {brand.contact.email}
        </a>
      </div>
    </motion.div>
  );
}
