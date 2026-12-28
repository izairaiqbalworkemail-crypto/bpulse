"use client";

import { useEffect } from "react";

import { recordVisit } from "@/lib/platform/client-actions";

/**
 * Records that the client opened the workspace, which sets the window for
 * "since your last visit". It writes no read state: messages and notifications
 * are marked read only when they are actually seen or explicitly opened.
 */
export function VisitMarker() {
  useEffect(() => {
    void recordVisit();
  }, []);
  return null;
}
