"use client";

import { gaMeasurementId } from "@/lib/analytics/ga";
import { openGaConsent } from "@/lib/analytics/consent";

export function AnalyticsChoices() {
  if (!gaMeasurementId()) return null;
  return (
    <button type="button" className="bp-ft-choice" onClick={() => openGaConsent()}>
      Analytics choices
    </button>
  );
}
