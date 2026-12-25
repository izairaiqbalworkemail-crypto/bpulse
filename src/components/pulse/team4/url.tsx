"use client";

import Link from "next/link";
import { useSyncExternalStore, type ReactNode } from "react";
import { bookingUrl } from "@/content/booking";

/* The selection lives in the address, so a view of the map can be shared. */
const EVENT = "team4-select";

const subscribe = (notify: () => void) => {
  window.addEventListener("popstate", notify);
  window.addEventListener(EVENT, notify);
  return () => {
    window.removeEventListener("popstate", notify);
    window.removeEventListener(EVENT, notify);
  };
};

export function useSearch(initial: string) {
  return useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => initial,
  );
}

export function hrefWith(search: string, values: Record<string, string>) {
  const params = new URLSearchParams(search);
  for (const [key, value] of Object.entries(values)) {
    if (value) params.set(key, value);
    else params.delete(key);
  }
  const query = params.toString();
  return (query ? "?" + query : "?") + "#map";
}

export function select(values: Record<string, string>) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(values)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  url.hash = "";
  window.history.replaceState(null, "", url);
  window.dispatchEvent(new Event(EVENT));
}

/**
 * "Book a call": the owner's scheduling link when one is set in booking.ts,
 * otherwise the enquiry page, carrying the person chosen on the map.
 */
export function BookLink({
  people,
  initial,
  className,
  children,
}: {
  people: string[];
  initial: string;
  className?: string;
  children: ReactNode;
}) {
  const search = useSearch(initial);
  if (bookingUrl)
    return (
      <a href={bookingUrl} className={className} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    );
  const person = new URLSearchParams(search).get("person") ?? "";
  const href = people.includes(person) ? `/start?person=${person}` : "/start";
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}
