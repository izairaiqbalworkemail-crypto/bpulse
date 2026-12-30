"use client";

import type { ReactNode } from "react";
import { useLayoutEffect } from "react";
import { usePathname } from "next/navigation";
import { Footer } from "@/components/Footer";
import { DirectStrip } from "@/components/direct/DirectStrip";
import { Masthead } from "@/components/primitives/Masthead";
import { scrollToSection, takeIntakeJump } from "@/lib/scroll-section";

export function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const report =
    pathname === "/report" ||
    pathname.startsWith("/report/") ||
    pathname.startsWith("/read/") ||
    pathname.startsWith("/match/") ||
    pathname.startsWith("/careers/application") ||
    pathname.startsWith("/careers/diagnostic/") ||
    pathname.startsWith("/careers/status/");
  // Application surfaces carry their own shell. The marketing masthead and
  // footer must not sit on top of a workspace.
  const app =
    pathname === "/workspace" || pathname.startsWith("/workspace/") ||
    pathname === "/portal" ||
    pathname.startsWith("/portal/") ||
    pathname === "/studio" ||
    pathname.startsWith("/studio/") ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/access";
  const hasPrivateShell = /^\/(workspace|admin)(\/|$)/.test(pathname);
  const home = pathname === "/";
  const bleed = !report && !home && !app;
  const strip =
    pathname === "/about" ||
    pathname.startsWith("/work") ||
    pathname.startsWith("/team");
  const mainClass = report
    ? "min-h-screen"
    : app
      ? "min-h-screen bg-paper"
      : home
        ? "min-h-screen"
        : "letter-bleed min-h-screen bg-paper";

  useLayoutEffect(() => {
    document.documentElement.classList.toggle("bp-home-page", home);
    document.documentElement.classList.toggle("letter-bleed", bleed);
    return () => {
      document.documentElement.classList.remove(
        "bp-home-page",
        "letter-bleed",
      );
    };
  }, [bleed, home]);

  useLayoutEffect(() => {
    if (hasPrivateShell) return;
    if ("scrollRestoration" in history) {
      history.scrollRestoration = "manual";
    }

    const jumpToHash = () => {
      const id = window.location.hash.replace(/^#/, "");
      if (!id) return false;
      if (!document.getElementById(id)) return false;
      requestAnimationFrame(() => scrollToSection(id));
      return true;
    };

    const pinTop = () => {
      // A restored application can already have focus (including its receipt)
      // by the time the browser fires pageshow or the delayed retry runs.
      if (pathname.startsWith("/careers") && document.querySelector("#apply:focus-within")) return;
      if (jumpToHash()) return;
      window.scrollTo(0, 0);
    };

    if (takeIntakeJump()) {
      window.history.replaceState(null, "", pathname);
      requestAnimationFrame(() => scrollToSection("intake"));
      return;
    }

    if (!jumpToHash()) {
      const retry = window.setTimeout(() => {
        if (!jumpToHash()) pinTop();
      }, 80);
      window.addEventListener("pageshow", pinTop);
      return () => {
        window.clearTimeout(retry);
        window.removeEventListener("pageshow", pinTop);
      };
    }

    // scrollToSection consumes the hash. A second jump would return to the top.
    if (pathname.startsWith("/careers")) return;
    window.addEventListener("pageshow", pinTop);
    return () => window.removeEventListener("pageshow", pinTop);
  }, [pathname, hasPrivateShell]);

  if (hasPrivateShell) return children;

  return (
    <>
      {report || app ? null : <Masthead />}
      <main id="main" className={mainClass}>
        {children}
      </main>
      {report || app ? null : (
        <>
          {home || !strip ? null : <DirectStrip />}
          <Footer />
        </>
      )}
    </>
  );
}
