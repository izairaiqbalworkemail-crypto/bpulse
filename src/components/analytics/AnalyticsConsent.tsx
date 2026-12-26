"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { gaMeasurementId, replayGaPageView } from "@/lib/analytics/ga";
import {
  applyGaConsent,
  clearGaCookies,
  GA_CONSENT_OPEN_EVENT,
  readGaConsent,
  writeGaConsent,
  type GaConsentChoice,
} from "@/lib/analytics/consent";
import { isPublicAnalyticsPath } from "@/lib/analytics/paths";
import s from "./consent.module.css";

const measurementId = gaMeasurementId();
const CONSENT_CHANGE_EVENT = "bp-ga-consent-change";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(CONSENT_CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(CONSENT_CHANGE_EVENT, onStoreChange);
  };
}

function serverChoice(): GaConsentChoice | null {
  return null;
}

export function AnalyticsConsent() {
  const pathname = usePathname();
  const choice = useSyncExternalStore(subscribe, readGaConsent, serverChoice);
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [forceOpen, setForceOpen] = useState(false);

  useEffect(() => {
    const reopen = () => setForceOpen(true);
    window.addEventListener(GA_CONSENT_OPEN_EVENT, reopen);
    return () => window.removeEventListener(GA_CONSENT_OPEN_EVENT, reopen);
  }, []);

  const open = hydrated && (forceOpen || choice === null);

  if (!measurementId || !pathname || !isPublicAnalyticsPath(pathname) || !open) {
    return null;
  }

  const decide = (next: GaConsentChoice) => {
    writeGaConsent(next);
    applyGaConsent(next);
    if (next === "granted") {
      replayGaPageView(pathname);
    } else {
      clearGaCookies();
    }
    window.dispatchEvent(new Event(CONSENT_CHANGE_EVENT));
    setForceOpen(false);
  };

  return (
    <div className={s.wrap} role="dialog" aria-labelledby="bp-ga-consent-title" aria-describedby="bp-ga-consent-copy">
      <div className={s.card}>
        <p className={s.kicker}>Analytics</p>
        <h2 id="bp-ga-consent-title" className={s.title}>
          Your visit. Your choice.
        </h2>
        <p id="bp-ga-consent-copy" className={s.copy}>
          Umami stays cookieless either way. Allowing analytics lets Google
          Analytics 4 set measurement cookies so visits can be counted.
          Advertising storage stays denied.{" "}
          <Link href="/security#analytics">Details</Link>
        </p>
        <div className={s.actions}>
          <button type="button" className="bp-btn bp-btn-quiet" onClick={() => decide("denied")}>
            {choice === "granted" ? "Withdraw" : "Only essential"}
          </button>
          <button type="button" className="bp-btn bp-btn-pulse" onClick={() => decide("granted")}>
            Allow analytics
          </button>
        </div>
      </div>
    </div>
  );
}
